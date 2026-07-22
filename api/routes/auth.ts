import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

// ====================== 前台用户客服接口 ======================
router.post('/chat/session', (req: Request, res: Response) => {
  const { userId, username } = req.body
  if (!username) {
    return res.status(400).json({ success: false, message: '缺少用户名' })
  }

  let session
  if (userId !== null && userId !== undefined) {
    session = db.prepare(`SELECT * FROM chat_sessions WHERE user_id = ?`).get(userId)
  }

  if (!session) {
    const runRes = db.prepare(`
      INSERT INTO chat_sessions (user_id, username, status, last_message, last_message_at)
      VALUES (?, ?, 'open', '', datetime('now'))
    `).run(userId, username)
    session = db.prepare(`SELECT * FROM chat_sessions WHERE id = ?`).get(runRes.lastInsertRowid)
    return res.json({ success: true, session, created: true })
  }
  res.json({ success: true, session, created: false })
})

router.post('/chat/message', (req: Request, res: Response) => {
  const { sessionId, content, sender } = req.body
  if (!sessionId || !content || !sender) {
    return res.status(400).json({ success: false, message: '参数缺失' })
  }
  const runRes = db.prepare(`
    INSERT INTO chat_messages (session_id, sender, content)
    VALUES (?, ?, ?)
  `).run(sessionId, sender, content)

  db.prepare(`
    UPDATE chat_sessions
    SET last_message = ?, last_message_at = datetime('now')
    WHERE id = ?
  `).run(content, sessionId)

  const msg = db.prepare(`SELECT * FROM chat_messages WHERE id = ?`).get(runRes.lastInsertRowid)
  res.json({ success: true, message: msg })
})

router.get('/chat/session/:id/messages', (req: Request, res: Response) => {
  const sid = Number(req.params.id)
  if (Number.isNaN(sid)) {
    return res.status(400).json({ success: false, message: '会话ID错误' })
  }
  const messages = db.prepare(`
    SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC
  `).all(sid)
  res.json({ success: true, messages })
})

// ====================== 管理员后台客服接口 ======================
router.get('/admin/chat/sessions', (req: Request, res: Response) => {
  const list = db.prepare(`
    SELECT * FROM chat_sessions ORDER BY last_message_at DESC
  `).all()
  res.json({ success: true, sessions: list })
})

router.get('/admin/chat/sessions/:id/messages', (req: Request, res: Response) => {
  const sid = Number(req.params.id)
  if (Number.isNaN(sid)) {
    return res.status(400).json({ success: false, message: '会话ID错误' })
  }
  const session = db.prepare(`SELECT * FROM chat_sessions WHERE id = ?`).get(sid)
  const messages = db.prepare(`
    SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC
  `).all(sid)
  res.json({ success: true, session, messages })
})

router.post('/admin/chat/sessions/:id/reply', (req: Request, res: Response) => {
  const sid = Number(req.params.id)
  const { content } = req.body
  if (Number.isNaN(sid) || !content) {
    return res.status(400).json({ success: false, message: '参数缺失' })
  }
  const runRes = db.prepare(`
    INSERT INTO chat_messages (session_id, sender, content)
    VALUES (?, 'admin', ?)
  `).run(sid, content)

  db.prepare(`
    UPDATE chat_sessions
    SET last_message = ?, last_message_at = datetime('now')
    WHERE id = ?
  `).run(content, sid)

  const msg = db.prepare(`SELECT * FROM chat_messages WHERE id = ?`).get(runRes.lastInsertRowid)
  res.json({ success: true, message: msg })
})

router.patch('/admin/chat/sessions/:id/status', (req: Request, res: Response) => {
  const sid = Number(req.params.id)
  const { status } = req.body
  if (!['open', 'closed'].includes(status)) {
    return res.status(400).json({ success: false, message: '状态非法' })
  }
  db.prepare(`UPDATE chat_sessions SET status = ? WHERE id = ?`).run(status, sid)
  res.json({ success: true, message: '状态修改成功' })
})

export default router