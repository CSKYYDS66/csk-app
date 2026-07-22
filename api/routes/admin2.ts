/**
 * 后台2 登录 API 路由
 * - 两层账号认证
 *   第一层：csk147258 / ab159357
 *   第二层：csk258147 / ab159357
 */
import { Router, type Request, type Response } from 'express'

const router = Router()

// 后台2 两层账号（硬编码）
const ADMIN2_LAYER1_USER = 'csk147258'
const ADMIN2_LAYER1_PWD = 'ab159357'
const ADMIN2_LAYER2_USER = 'csk258147'
const ADMIN2_LAYER2_PWD = 'ab159357'

// 第一层验证
router.post('/login', (req: Request, res: Response): void => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    res.status(400).json({ success: false, message: '账号和密码不能为空' })
    return
  }

  if (username !== ADMIN2_LAYER1_USER || password !== ADMIN2_LAYER1_PWD) {
    res.status(401).json({ success: false, message: '第一层账号或密码错误' })
    return
  }

  res.json({ success: true, message: '第一层验证通过，请输入第二层账号密码' })
})

// 第二层验证
router.post('/verify', (req: Request, res: Response): void => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    res.status(400).json({ success: false, message: '账号和密码不能为空' })
    return
  }

  if (username !== ADMIN2_LAYER2_USER || password !== ADMIN2_LAYER2_PWD) {
    res.status(401).json({ success: false, message: '第二层账号或密码错误' })
    return
  }

  const token = Buffer.from(`admin2:${username}:${Date.now()}`).toString('base64')
  res.json({ success: true, message: '登录成功', token })
})

export default router
