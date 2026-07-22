/**
 * 后台管理 API 路由
 * - 登录：固定账号 csk666 / qw258369（硬编码，不入库）
 * - 我的消息（系统消息）
 * - 客户消息（客服会话 + 消息管理）
 */
import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

const ADMIN_USERNAME = 'csk666'
const ADMIN_PASSWORD = 'qw258369'

interface MessageRow {
  id: number
  content: string
  sender: string
  created_at: string
}

interface SessionRow {
  id: number
  user_id: number | null
  username: string
  status: string
  last_message: string
  last_message_at: string
  created_at: string
  message_count?: number
}

interface ChatMessageRow {
  id: number
  session_id: number
  sender: string
  content: string
  created_at: string
}

// ===== 管理员登录 =====

router.post('/login', (req: Request, res: Response): void => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    res.status(400).json({ success: false, message: '账号和密码不能为空' })
    return
  }

  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    res.status(401).json({ success: false, message: '管理员账号或密码错误' })
    return
  }

  const token = Buffer.from(`admin:${username}:${Date.now()}`).toString('base64')
  res.json({ success: true, message: '登录成功', token })
})

// ===== 系统消息（保留原有"我的消息"功能） =====

router.get('/messages', (req: Request, res: Response): void => {
  const rows = db.prepare(
    'SELECT * FROM messages ORDER BY created_at DESC LIMIT 50'
  ).all() as MessageRow[]
  res.json({ success: true, messages: rows })
})

router.post('/messages', (req: Request, res: Response): void => {
  const { content } = req.body || {}
  if (!content || typeof content !== 'string') {
    res.status(400).json({ success: false, message: '消息内容不能为空' })
    return
  }
  const result = db.prepare(
    'INSERT INTO messages (content, sender) VALUES (?, ?)'
  ).run(content, 'admin')
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid) as MessageRow
  res.json({ success: true, message: msg })
})

router.delete('/messages/:id', (req: Request, res: Response): void => {
  const id = Number(req.params.id)
  if (!id) {
    res.status(400).json({ success: false, message: '无效的消息 ID' })
    return
  }
  db.prepare('DELETE FROM messages WHERE id = ?').run(id)
  res.json({ success: true, message: '消息已删除' })
})

// ===== 客户消息：会话管理 =====

/**
 * 获取所有客户会话（按最后消息时间倒序），并附上消息数
 * GET /api/admin/chat/sessions
 */
router.get('/chat/sessions', (_req: Request, res: Response): void => {
  const rows = db.prepare(`
    SELECT s.*, (
      SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id
    ) AS message_count
    FROM chat_sessions s
    ORDER BY s.last_message_at DESC
  `).all() as SessionRow[]
  res.json({ success: true, sessions: rows })
})

/**
 * 全量聊天消息（按时间倒序，limit 控制）
 * GET /api/admin/chat/messages?limit=200
 * 用于"聊天消息"详情页呈现全局聊天框
 */
router.get('/chat/messages', (req: Request, res: Response): void => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 500)
  const rows = db
    .prepare(
      `SELECT m.*, s.username AS session_username
       FROM chat_messages m
       LEFT JOIN chat_sessions s ON m.session_id = s.id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT ?`,
    )
    .all(limit) as (ChatMessageRow & { session_username?: string })[]
  res.json({ success: true, messages: rows })
})

/**
 * 获取指定会话的全部消息
 * GET /api/admin/chat/sessions/:id/messages
 */
router.get('/chat/sessions/:id/messages', (req: Request, res: Response): void => {
  const sid = Number(req.params.id)
  if (!sid) {
    res.status(400).json({ success: false, message: '会话 ID 无效' })
    return
  }
  const session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(sid) as SessionRow | undefined
  if (!session) {
    res.status(404).json({ success: false, message: '会话不存在' })
    return
  }
  const messages = db.prepare(
    'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC'
  ).all(sid) as ChatMessageRow[]
  res.json({ success: true, session, messages })
})

/**
 * 管理员回复（追加一条 sender='admin' 的消息）
 * POST /api/admin/chat/sessions/:id/reply
 * body: { content }
 */
router.post('/chat/sessions/:id/reply', (req: Request, res: Response): void => {
  const sid = Number(req.params.id)
  const { content } = req.body || {}
  if (!sid) {
    res.status(400).json({ success: false, message: '会话 ID 无效' })
    return
  }
  if (!content || typeof content !== 'string' || !content.trim()) {
    res.status(400).json({ success: false, message: '回复内容不能为空' })
    return
  }
  const session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(sid) as SessionRow | undefined
  if (!session) {
    res.status(404).json({ success: false, message: '会话不存在' })
    return
  }

  const result = db.prepare(
    'INSERT INTO chat_messages (session_id, sender, content) VALUES (?, ?, ?)'
  ).run(sid, 'admin', content.trim())
  db.prepare(
    "UPDATE chat_sessions SET last_message = ?, last_message_at = datetime('now') WHERE id = ?"
  ).run(content.trim().slice(0, 80), sid)

  const msg = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(result.lastInsertRowid) as ChatMessageRow
  res.json({ success: true, message: msg })
})

/**
 * 关闭 / 重新打开 会话
 * PATCH /api/admin/chat/sessions/:id/status
 * body: { status: 'open' | 'closed' }
 */
router.patch('/chat/sessions/:id/status', (req: Request, res: Response): void => {
  const sid = Number(req.params.id)
  const { status } = req.body || {}
  if (!sid) {
    res.status(400).json({ success: false, message: '会话 ID 无效' })
    return
  }
  if (status !== 'open' && status !== 'closed') {
    res.status(400).json({ success: false, message: '状态值无效' })
    return
  }
  const r = db.prepare('UPDATE chat_sessions SET status = ? WHERE id = ?').run(status, sid)
  if (r.changes === 0) {
    res.status(404).json({ success: false, message: '会话不存在' })
    return
  }
  res.json({ success: true, message: '状态已更新' })
})

/**
 * 删除单个会话及消息
 * DELETE /api/admin/chat/sessions/:id
 */
router.delete('/chat/sessions/:id', (req: Request, res: Response): void => {
  const sid = Number(req.params.id)
  if (!sid) {
    res.status(400).json({ success: false, message: '会话 ID 无效' })
    return
  }
  db.prepare('DELETE FROM chat_messages WHERE session_id = ?').run(sid)
  const r = db.prepare('DELETE FROM chat_sessions WHERE id = ?').run(sid)
  if (r.changes === 0) {
    res.status(404).json({ success: false, message: '会话不存在' })
    return
  }
  res.json({ success: true, message: '会话已删除' })
})

// ===== 数据概览 =====

router.get('/stats', (_req: Request, res: Response): void => {
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count
  const productCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE status = 'active'").get() as { count: number }).count
  const unlistedCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE status = 'unlisted'").get() as { count: number }).count
  const sessionCount = (db.prepare('SELECT COUNT(*) as count FROM chat_sessions').get() as { count: number }).count
  const chatCount = (db.prepare('SELECT COUNT(*) as count FROM chat_messages').get() as { count: number }).count
  const msgCount = (db.prepare('SELECT COUNT(*) as count FROM messages').get() as { count: number }).count
  const orderCount = (db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number }).count

  res.json({
    success: true,
    stats: {
      users: userCount,
      activeProducts: productCount,
      unlistedProducts: unlistedCount,
      orders: orderCount,
      sessions: sessionCount,
      chatMessages: chatCount,
      messages: msgCount,
    },
  })
})

export default router
