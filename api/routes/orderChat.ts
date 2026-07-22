/**
 * 订单聊天路由 — 独立于智能客服系统
 * 每个订单有独立的聊天会话，消息不会出现在智能客服中
 */
import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

interface OrderChatSession {
  id: number
  order_no: string
  buyer_id: number | null
  buyer_username: string
  product_name: string
  status: string
  last_message: string
  last_message_at: string
  created_at: string
}

interface OrderChatMessage {
  id: number
  session_id: number
  sender: 'user' | 'admin'
  content: string
  image_url: string
  created_at: string
}

/**
 * 创建/获取订单聊天会话
 * POST /api/order-chat/session
 * body: { orderNo, buyerId, buyerUsername, productName }
 */
router.post('/session', (req: Request, res: Response): void => {
  try {
    const { orderNo, buyerId, buyerUsername, productName } = req.body

    if (!orderNo || !buyerUsername || !productName) {
      res.status(400).json({ success: false, error: '缺少必要参数' })
      return
    }

    // 查找该订单的已有会话
    const existing = db.prepare(
      'SELECT * FROM order_chat_sessions WHERE order_no = ? ORDER BY last_message_at DESC LIMIT 1'
    ).get(orderNo) as OrderChatSession | undefined

    if (existing) {
      res.json({ success: true, session: existing, created: false })
      return
    }

    // 创建新会话
    const result = db.prepare(
      `INSERT INTO order_chat_sessions (order_no, buyer_id, buyer_username, product_name, status, last_message, last_message_at)
       VALUES (?, ?, ?, ?, 'open', '', datetime('now'))`
    ).run(orderNo, buyerId ?? null, buyerUsername, productName)

    const session = db.prepare('SELECT * FROM order_chat_sessions WHERE id = ?').get(result.lastInsertRowid) as OrderChatSession
    res.json({ success: true, session, created: true })
  } catch (err) {
    console.error('[订单聊天] 创建会话失败', err)
    res.status(500).json({ success: false, error: '创建会话失败' })
  }
})

/**
 * 发送消息
 * POST /api/order-chat/message
 * body: { sessionId, sender, content, imageUrl }
 */
router.post('/message', (req: Request, res: Response): void => {
  try {
    const { sessionId, sender, content, imageUrl } = req.body

    if (!sessionId || !sender) {
      res.status(400).json({ success: false, error: '参数不完整' })
      return
    }

    if (!content && !imageUrl) {
      res.status(400).json({ success: false, error: '消息内容或图片不能为空' })
      return
    }

    if (!['user', 'admin'].includes(sender)) {
      res.status(400).json({ success: false, error: 'sender 必须是 user 或 admin' })
      return
    }

    // 限制图片大小（base64 约 3MB）
    const img = imageUrl || ''
    if (img.length > 3 * 1024 * 1024) {
      res.status(400).json({ success: false, error: '图片太大，请压缩后发送' })
      return
    }

    const session = db.prepare('SELECT id FROM order_chat_sessions WHERE id = ?').get(sessionId)
    if (!session) {
      res.status(404).json({ success: false, error: '会话不存在' })
      return
    }

    const result = db.prepare(
      'INSERT INTO order_chat_messages (session_id, sender, content, image_url) VALUES (?, ?, ?, ?)'
    ).run(sessionId, sender, content || '', img)

    const lastMsg = content || '[图片]'
    db.prepare(
      `UPDATE order_chat_sessions SET last_message = ?, last_message_at = datetime('now') WHERE id = ?`
    ).run(lastMsg.slice(0, 80), sessionId)

    const msg = db.prepare('SELECT * FROM order_chat_messages WHERE id = ?').get(result.lastInsertRowid) as OrderChatMessage
    res.json({ success: true, message: msg })
  } catch (err) {
    console.error('[订单聊天] 发送消息失败', err)
    res.status(500).json({ success: false, error: '发送消息失败' })
  }
})

/**
 * 获取会话消息列表
 * GET /api/order-chat/session/:id/messages
 */
router.get('/session/:id/messages', (req: Request, res: Response): void => {
  try {
    const sessionId = Number(req.params.id)
    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }

    const messages = db.prepare(
      'SELECT * FROM order_chat_messages WHERE session_id = ? ORDER BY created_at ASC'
    ).all(sessionId) as OrderChatMessage[]

    res.json({ success: true, messages })
  } catch (err) {
    console.error('[订单聊天] 获取消息失败', err)
    res.status(500).json({ success: false, error: '获取消息失败' })
  }
})

/**
 * 获取会话信息
 * GET /api/order-chat/session/:id
 */
router.get('/session/:id', (req: Request, res: Response): void => {
  try {
    const sessionId = Number(req.params.id)
    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }

    const session = db.prepare('SELECT * FROM order_chat_sessions WHERE id = ?').get(sessionId) as OrderChatSession | undefined
    if (!session) {
      res.status(404).json({ success: false, error: '会话不存在' })
      return
    }

    res.json({ success: true, session })
  } catch (err) {
    console.error('[订单聊天] 获取会话失败', err)
    res.status(500).json({ success: false, error: '获取会话失败' })
  }
})

/**
 * 删除单条消息
 * DELETE /api/order-chat/message/:id
 */
router.delete('/message/:id', (req: Request, res: Response): void => {
  try {
    const msgId = Number(req.params.id)
    if (!msgId || msgId <= 0) {
      res.status(400).json({ success: false, error: '消息ID无效' })
      return
    }

    const msg = db.prepare('SELECT session_id FROM order_chat_messages WHERE id = ?').get(msgId)
    if (!msg) {
      res.status(404).json({ success: false, error: '消息不存在' })
      return
    }

    db.prepare('DELETE FROM order_chat_messages WHERE id = ?').run(msgId)
    res.json({ success: true, message: '消息已删除' })
  } catch (err) {
    console.error('[订单聊天] 删除消息失败', err)
    res.status(500).json({ success: false, error: '删除消息失败' })
  }
})

/**
 * 删除整个会话及所有消息
 * DELETE /api/order-chat/session/:id
 */
router.delete('/session/:id', (req: Request, res: Response): void => {
  try {
    const sessionId = Number(req.params.id)
    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }

    db.prepare('DELETE FROM order_chat_messages WHERE session_id = ?').run(sessionId)
    const r = db.prepare('DELETE FROM order_chat_sessions WHERE id = ?').run(sessionId)
    if (r.changes === 0) {
      res.status(404).json({ success: false, error: '会话不存在' })
      return
    }

    res.json({ success: true, message: '会话已删除' })
  } catch (err) {
    console.error('[订单聊天] 删除会话失败', err)
    res.status(500).json({ success: false, error: '删除会话失败' })
  }
})

/**
 * 管理员：获取所有订单聊天会话列表
 * GET /api/order-chat/sessions
 */
router.get('/sessions', (_req: Request, res: Response): void => {
  try {
    const sessions = db.prepare(
      `SELECT s.*, (
        SELECT COUNT(*) FROM order_chat_messages m WHERE m.session_id = s.id
      ) AS message_count
      FROM order_chat_sessions s
      ORDER BY s.last_message_at DESC`
    ).all() as (OrderChatSession & { message_count: number })[]

    res.json({ success: true, sessions })
  } catch (err) {
    console.error('[订单聊天] 获取会话列表失败', err)
    res.status(500).json({ success: false, error: '获取会话列表失败' })
  }
})

export default router
