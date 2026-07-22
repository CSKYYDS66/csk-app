/**
 * This is a API server
 * - 启动入口
 * - 装载路由 + 会话头解析中间件
 */
import express, { type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import authRoutes from './routes/auth.js'
import productRoutes from './routes/products.js'
import adminRoutes from './routes/admin.js'
import chatRoutes from './routes/chat.js'
import userRoutes from './routes/users.js'
import orderRoutes from './routes/orders.js'
import orderChatRoutes from './routes/orderChat.js'
import paymentRoutes from './routes/payment.js'
import admin2Routes from './routes/admin2.js'

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * 会话头解析中间件（非阻塞）
 * - 解析 X-User-Id / X-Username / X-Session-Type / Authorization 头
 * - 解析成功时把 req.session 上挂上结构化用户对象
 * - 不强制 401 / 403，由各路由决定是否强制要求登录态
 */
interface SessionInfo {
  userId: number | null
  username: string | null
  sessionType: 'user' | 'admin' | null
  token: string | null
}

declare module 'express-serve-static-core' {
  interface Request {
    session?: SessionInfo
  }
}

app.use((req: Request, _res: Response, next: NextFunction) => {
  const headers = req.headers
  const userIdRaw = headers['x-user-id']
  const usernameRaw = headers['x-username']
  const sessionTypeRaw = headers['x-session-type']
  const authHeader =
    typeof headers['authorization'] === 'string' ? headers['authorization'] : null

  const userIdNum =
    typeof userIdRaw === 'string' && userIdRaw.trim() !== ''
      ? Number(userIdRaw)
      : NaN
  const userId =
    typeof userIdRaw === 'string' && !Number.isNaN(userIdNum) && userIdNum > 0
      ? userIdNum
      : null
  const username =
    typeof usernameRaw === 'string' && usernameRaw.trim() !== ''
      ? usernameRaw
      : null
  const sessionType: 'user' | 'admin' | null =
    sessionTypeRaw === 'admin' || sessionTypeRaw === 'user'
      ? sessionTypeRaw
      : null
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : null

  req.session = { userId, username, sessionType, token }
  next()
})

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/admin', adminRoutes)
// 唯一改动：把 /api/chat → /api，避免路径嵌套404
app.use('/api', chatRoutes)
app.use('/api/users', userRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/order-chat', orderChatRoutes)
app.use('/api/admin2', admin2Routes)

/**
 * health
 */
app.get('/api/health', (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'ok',
  })
})

// 托管前端静态文件（dist 目录）
const distPath = path.resolve(process.cwd(), 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))

  // SPA 路由回退：非 API 请求都返回 index.html
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      next()
      return
    }
    const indexPath = path.join(distPath, 'index.html')
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath)
    } else {
      next()
    }
  })
}

/**
 * error handler middleware
 */
app.use((error: Error, _req: Request, res: Response, _next: unknown) => {
  void _next;
  console.error('[API Error]', error)
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app