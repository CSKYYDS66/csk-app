/**
 * 客服聊天路由 - 统一消息存储与调用
 * 支持用户侧和管理员侧实时消息互通
 */
import { Router } from 'express'
import db from '../db.js'

const router = Router()

interface ChatMessage {
  id: number
  session_id: number
  sender: 'user' | 'bot' | 'admin'
  content: string
  created_at: string
}

/**
 * 创建/获取会话
 * POST /api/chat/session
 * body: { userId, username }
 */
router.post('/chat/session', (req, res) => {
  try {
    const { userId, username } = req.body

    if (!username || typeof username !== 'string' || !username.trim()) {
      res.status(400).json({ success: false, error: '用户名不能为空' })
      return
    }

    const cleanUsername = username.trim()

    // 检查是否已有该用户的会话（游客用 localStorage sessionId，登录用户用 user_id）
    if (userId) {
      const existingSession = db.prepare(
        'SELECT * FROM chat_sessions WHERE user_id = ? ORDER BY last_message_at DESC LIMIT 1'
      ).get(userId) as { id: number; status: string } | undefined

      if (existingSession) {
        res.json({
          success: true,
          session: {
            id: existingSession.id,
            status: existingSession.status
          },
          created: false
        })
        return
      }
    }

    // 创建新会话
    const stmt = db.prepare(`
      INSERT INTO chat_sessions(user_id, username, status, last_message, last_message_at)
      VALUES (?, ?, 'open', '', datetime('now'))
    `)
    const result = stmt.run(userId ?? null, cleanUsername)

    res.json({
      success: true,
      session: {
        id: result.lastInsertRowid,
        status: 'open'
      },
      created: true
    })
  } catch (err) {
    console.error('[创建会话失败]', err)
    res.status(500).json({ success: false, error: '创建会话失败' })
  }
})

/**
 * 发送消息
 * POST /api/chat/message
 * body: { sessionId, sender, content }
 */
router.post('/chat/message', (req, res) => {
  try {
    const { sessionId, sender, content } = req.body

    if (!sessionId || !sender || !content) {
      res.status(400).json({ success: false, error: '参数不完整' })
      return
    }

    if (!['user', 'bot', 'admin'].includes(sender)) {
      res.status(400).json({ success: false, error: 'sender 必须是 user/bot/admin' })
      return
    }

    // 插入消息
    const stmt = db.prepare(`
      INSERT INTO chat_messages(session_id, sender, content)
      VALUES (?, ?, ?)
    `)
    const result = stmt.run(sessionId, sender, content)

    // 更新会话最后消息时间和内容
    db.prepare(`
      UPDATE chat_sessions
      SET last_message = ?, last_message_at = datetime('now')
      WHERE id = ?
    `).run(content.slice(0, 80), sessionId)

    // 返回新创建的消息（包含完整信息）
    const newMsg = db.prepare(
      'SELECT id, session_id, sender, content, created_at FROM chat_messages WHERE id = ?'
    ).get(result.lastInsertRowid) as ChatMessage

    res.json({ success: true, message: newMsg })
  } catch (err) {
    console.error('[保存消息失败]', err)
    res.status(500).json({ success: false, error: '消息入库失败' })
  }
})

/**
 * 获取会话消息列表
 * GET /api/chat/session/:id/messages
 */
router.get('/chat/session/:id/messages', (req, res) => {
  try {
    const sessionId = Number(req.params.id)

    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }

    const list = db.prepare(`
      SELECT id, session_id, sender, content, created_at
      FROM chat_messages
      WHERE session_id = ?
      ORDER BY created_at ASC
    `).all(sessionId) as ChatMessage[]

    res.json({
      success: true,
      messages: list
    })
  } catch (err) {
    console.error('[读取消息失败]', err)
    res.status(500).json({ success: false, error: '读取消息失败' })
  }
})

/**
 * 获取会话信息
 * GET /api/chat/session/:id
 */
router.get('/chat/session/:id', (req, res) => {
  try {
    const sessionId = Number(req.params.id)

    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }

    const session = db.prepare(`
      SELECT id, user_id, username, status, last_message, last_message_at, created_at
      FROM chat_sessions
      WHERE id = ?
    `).get(sessionId)

    if (!session) {
      res.status(404).json({ success: false, error: '会话不存在' })
      return
    }

    res.json({ success: true, session })
  } catch (err) {
    console.error('[获取会话失败]', err)
    res.status(500).json({ success: false, error: '获取会话失败' })
  }
})

/**
 * 删除单条聊天消息
 * DELETE /api/chat/message/:id
 */
router.delete('/chat/message/:id', (req, res) => {
  try {
    const msgId = Number(req.params.id)
    if (!msgId || msgId <= 0) {
      res.status(400).json({ success: false, error: '消息ID无效' })
      return
    }
    const msg = db.prepare('SELECT session_id FROM chat_messages WHERE id = ?').get(msgId) as { session_id: number } | undefined
    if (!msg) {
      res.status(404).json({ success: false, error: '消息不存在' })
      return
    }
    db.prepare('DELETE FROM chat_messages WHERE id = ?').run(msgId)
    res.json({ success: true, message: '消息已删除' })
  } catch (err) {
    console.error('[删除消息失败]', err)
    res.status(500).json({ success: false, error: '删除消息失败' })
  }
})

/**
 * 删除会话及其所有消息（用户侧）
 * DELETE /api/chat/session/:id
 */
router.delete('/chat/session/:id', (req, res) => {
  try {
    const sessionId = Number(req.params.id)
    if (!sessionId || sessionId <= 0) {
      res.status(400).json({ success: false, error: '会话ID无效' })
      return
    }
    db.prepare('DELETE FROM chat_messages WHERE session_id = ?').run(sessionId)
    const r = db.prepare('DELETE FROM chat_sessions WHERE id = ?').run(sessionId)
    if (r.changes === 0) {
      res.status(404).json({ success: false, error: '会话不存在' })
      return
    }
    res.json({ success: true, message: '会话已删除' })
  } catch (err) {
    console.error('[删除会话失败]', err)
    res.status(500).json({ success: false, error: '删除会话失败' })
  }
})

export default router