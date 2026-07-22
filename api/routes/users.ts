/**
 * 用户管理 API
 * - 用于嵌入式后台 / admin-panel 的"注册用户总数"详情页
 */
import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

interface UserRow {
  id: number
  username: string
  password: string
  avatar: string
  created_at: string
  product_count?: number
}

/**
 * 列出全部注册用户（含商品发布数）
 * GET /api/users
 */
router.get('/', (_req: Request, res: Response): void => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.password, u.avatar, u.created_at,
              (SELECT COUNT(*) FROM products p WHERE p.user_id = u.id) AS product_count
       FROM users u
       ORDER BY u.id DESC`,
    )
    .all() as UserRow[]
  res.json({ success: true, users: rows })
})

/**
 * 获取单个用户信息（含头像）
 * GET /api/users/profile?username=xxx
 */
router.get('/profile', (req: Request, res: Response): void => {
  const username = req.query.username as string
  const session = req.session
  const targetName = username || session?.username || ''
  if (!targetName) {
    res.status(400).json({ success: false, message: '缺少用户名' })
    return
  }
  const row = db.prepare('SELECT id, username, avatar, created_at FROM users WHERE username = ?').get(targetName) as UserRow | undefined
  if (!row) {
    res.status(404).json({ success: false, message: '用户不存在' })
    return
  }
  res.json({ success: true, user: { id: row.id, username: row.username, avatar: row.avatar, created_at: row.created_at } })
})

/**
 * 更新用户头像
 * POST /api/users/avatar
 * body: { avatar: "data:image/...base64..." }
 */
router.post('/avatar', (req: Request, res: Response): void => {
  const { avatar } = req.body || {}
  const session = req.session
  const username = session?.username
  if (!username) {
    res.status(401).json({ success: false, message: '请先登录' })
    return
  }
  if (!avatar || typeof avatar !== 'string') {
    res.status(400).json({ success: false, message: '头像数据无效' })
    return
  }
  // 限制头像大小（base64 约 2MB）
  if (avatar.length > 3 * 1024 * 1024) {
    res.status(400).json({ success: false, message: '头像文件过大，请选择小于2MB的图片' })
    return
  }
  const result = db.prepare('UPDATE users SET avatar = ? WHERE username = ?').run(avatar, username)
  if (result.changes === 0) {
    res.status(404).json({ success: false, message: '用户不存在' })
    return
  }
  res.json({ success: true, message: '头像更新成功', avatar })
})

/**
 * 删除用户
 * DELETE /api/users/:id
 */
router.delete('/:id', (req: Request, res: Response): void => {
  const id = Number(req.params.id)
  if (!id) {
    res.status(400).json({ success: false, message: '无效的用户 ID' })
    return
  }
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, message: '用户不存在' })
    return
  }
  res.json({ success: true, message: '用户已删除' })
})

export default router
