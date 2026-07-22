/**
 * 商品 API 路由
 * - 列表 / 上架 / 我的 / 删除 / 后台下架
 */
import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

interface ProductRow {
  id: number
  user_id: number
  username: string
  name: string
  price: number
  category: string
  description: string
  status: string
  created_at: string
}

/**
 * 获取商品列表（可按分类筛选）
 * GET /api/products?category=代练|陪玩
 */
router.get('/', (req: Request, res: Response): void => {
  const { category } = req.query
  let rows: ProductRow[]

  if (category && (category === '代练' || category === '陪玩')) {
    rows = db.prepare(
      `SELECT * FROM products WHERE status = 'active' AND category = ? ORDER BY created_at DESC`
    ).all(category) as ProductRow[]
  } else {
    rows = db.prepare(
      `SELECT * FROM products WHERE status = 'active' ORDER BY created_at DESC`
    ).all() as ProductRow[]
  }

  res.json({ success: true, products: rows })
})

/**
 * 上架商品（实时存储）
 * POST /api/products
 * body: { name, price, category, description, userId, username }
 * 校验：
 *  - 必须登录：请求头 X-User-Id / X-Username 或 body 中 userId/username 必须能识别到登录账号
 *  - 缺一不可：识别不到登录账号 → 直接抛出「用户信息缺失」
 */
router.post('/', (req: Request, res: Response): void => {
  const { name, price, category, description, userId: userIdBody, username: usernameBody } =
    req.body || {}

  // 优先从 req.session 取登录态（中间件已解析 X-* headers）
  const session = (req as { session?: { userId: number | null; username: string | null } })
    .session
  const headerUserId = session?.userId ?? null
  const headerUsername = session?.username ?? null

  // 兜底再读 body（兼容旧客户端没有带头的情况）
  const userIdNum =
    typeof userIdBody === 'number'
      ? userIdBody
      : typeof userIdBody === 'string' && userIdBody.trim() !== ''
        ? Number(userIdBody)
        : NaN
  const userId =
    headerUserId ??
    ((typeof userIdBody === 'string' || typeof userIdBody === 'number') &&
    !Number.isNaN(userIdNum) &&
    userIdNum > 0
      ? userIdNum
      : null)
  const username = (headerUsername ?? (typeof usernameBody === 'string' ? usernameBody : null)) || null

  // 参数校验
  if (!name || typeof name !== 'string') {
    res.status(400).json({ success: false, message: '商品名称不能为空' })
    return
  }
  // 名称限 30 字
  if (name.length > 30) {
    res.status(400).json({ success: false, message: '商品名称不能超过 30 字' })
    return
  }
  if (price === undefined || price === null || isNaN(Number(price)) || Number(price) < 0) {
    res.status(400).json({ success: false, message: '价格必须为非负数字' })
    return
  }
  if (category !== '代练' && category !== '陪玩') {
    res.status(400).json({ success: false, message: '分类只能为「代练」或「陪玩」' })
    return
  }
  const desc = typeof description === 'string' ? description : ''
  if (desc.length > 100) {
    res.status(400).json({ success: false, message: '商品描述不能超过 100 字' })
    return
  }

  // 强制登录态校验：必须能从 header / body 识别出登录账号
  if (!userId || !username) {
    res.status(401).json({ success: false, message: '用户信息缺失，请先登录后再上架' })
    return
  }

  // 用户端兜底：普通用户走前端本地注册，users 表里可能没有对应账号。
  // 这里按 username 自动补齐一行（占位密码），既避免外键报错也避免用户信息缺失。
  // 管理员账号密码仍按要求只存在前端（双层校验），不参与此兜底逻辑。
  let actualUserId = userId
  const userRow = db
    .prepare('SELECT id FROM users WHERE username = ?')
    .get(username) as { id: number } | undefined
  if (userRow) {
    // 即使 header 提供了 userId，也以 users 表里这个 username 的 id 为准
    // 避免前后端 id 不一致导致外键错位
    actualUserId = userRow.id
  } else {
    const placeholderPwd = `frontend-${Date.now().toString(36)}`
    const ins = db
      .prepare('INSERT INTO users (username, password) VALUES (?, ?)')
      .run(username, placeholderPwd)
    actualUserId = Number(ins.lastInsertRowid)
  }

  const result = db.prepare(
    `INSERT INTO products (user_id, username, name, price, category, description)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(actualUserId, username, name, Number(price), category, desc)

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid) as ProductRow

  res.json({ success: true, message: '上架成功', product })
})

/**
 * 显式兜底：确保 username 在 users 表中存在（不存在就写入占位行）
 * POST /api/products/_ensure_user
 * body: { username }
 * 返回: { success, userId, created }
 */
router.post('/_ensure_user', (req: Request, res: Response): void => {
  const { username } = req.body || {}
  if (!username || typeof username !== 'string') {
    res.status(400).json({ success: false, message: '用户名不能为空' })
    return
  }
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as
    | { id: number }
    | undefined
  if (exists) {
    res.json({ success: true, userId: exists.id, created: false })
    return
  }
  const placeholderPwd = `frontend-${Date.now().toString(36)}`
  const r = db
    .prepare('INSERT INTO users (username, password) VALUES (?, ?)')
    .run(username, placeholderPwd)
  res.json({ success: true, userId: r.lastInsertRowid, created: true })
})

/**
 * 获取我的商品
 * GET /api/products/my?userId=123  或  ?username=xxx
 */
router.get('/my', (req: Request, res: Response): void => {
  const userId = Number(req.query.userId)
  const username = typeof req.query.username === 'string' ? req.query.username : ''
  if (!userId && !username) {
    res.status(400).json({ success: false, message: '缺少 userId 或 username' })
    return
  }
  let rows: ProductRow[]
  if (username) {
    rows = db.prepare(
      `SELECT * FROM products WHERE username = ? ORDER BY created_at DESC`
    ).all(username) as ProductRow[]
  } else {
    rows = db.prepare(
      `SELECT * FROM products WHERE user_id = ? ORDER BY created_at DESC`
    ).all(userId) as ProductRow[]
  }

  res.json({ success: true, products: rows })
})

/**
 * 删除商品（点击红色垃圾桶）
 * DELETE /api/products/:id
 */
router.delete('/:id', (req: Request, res: Response): void => {
  const id = Number(req.params.id)
  if (!id) {
    res.status(400).json({ success: false, message: '无效的商品 ID' })
    return
  }

  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, message: '商品不存在' })
    return
  }

  res.json({ success: true, message: '商品已删除' })
})

/**
 * 后台下架商品
 * PATCH /api/products/:id/unlist
 */
router.patch('/:id/unlist', (req: Request, res: Response): void => {
  const id = Number(req.params.id)
  if (!id) {
    res.status(400).json({ success: false, message: '无效的商品 ID' })
    return
  }

  const result = db.prepare(
    `UPDATE products SET status = 'unlisted' WHERE id = ?`
  ).run(id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, message: '商品不存在' })
    return
  }

  res.json({ success: true, message: '商品已下架' })
})

/**
 * 后台重新上架
 * PATCH /api/products/:id/relist
 */
router.patch('/:id/relist', (req: Request, res: Response): void => {
  const id = Number(req.params.id)
  if (!id) {
    res.status(400).json({ success: false, message: '无效的商品 ID' })
    return
  }
  const result = db.prepare(
    `UPDATE products SET status = 'active' WHERE id = ?`
  ).run(id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, message: '商品不存在' })
    return
  }
  res.json({ success: true, message: '商品已上架' })
})

/**
 * 后台获取所有商品（含已下架）
 * GET /api/products/admin/all
 */
router.get('/admin/all', (req: Request, res: Response): void => {
  const rows = db.prepare(
    `SELECT * FROM products ORDER BY created_at DESC`
  ).all() as ProductRow[]
  res.json({ success: true, products: rows })
})

export default router
