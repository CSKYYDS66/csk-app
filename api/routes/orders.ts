/**
 * 订单与支付路由
 * - 创建订单（POST /api/orders/create）
 * - H5支付（POST /api/payment/h5）
 * - 支付回调（POST /api/payment/notify）
 * - 查询订单状态（GET /api/orders/:orderNo）
 * - 我的订单（GET /api/orders/my）
 *
 * 微信H5支付接入说明：
 * 1. 需要在微信支付商户平台开通H5支付
 * 2. 配置 .env 中的 WX_APPID / WX_MCHID / WX_API_KEY / WX_NOTIFY_URL
 * 3. 本文件中的 mockPay 为模拟支付，真实环境下替换为微信统一下单API
 */
import { Router, type Request, type Response } from 'express'
import db from '../db.js'
import crypto from 'crypto'

const router = Router()

// 微信支付配置（从 .env 读取）
const WX_APPID = process.env.WX_APPID || ''
const WX_MCHID = process.env.WX_MCHID || ''
const WX_API_KEY = process.env.WX_API_KEY || ''
const WX_NOTIFY_URL = process.env.WX_NOTIFY_URL || ''

interface OrderRow {
  id: number
  order_no: string
  product_id: number
  product_name: string
  price: number
  buyer_id: number | null
  buyer_username: string
  seller_username: string
  status: string
  pay_method: string
  trade_type: string
  transaction_id: string
  created_at: string
  paid_at: string
}

interface ProductRow {
  id: number
  user_id: number
  username: string
  name: string
  price: number
  category: string
  status: string
}

/**
 * 生成订单号: GH + 年月日时分秒 + 4位随机数
 */
function genOrderNo(): string {
  const now = new Date()
  const stamp =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `GH${stamp}${rand}`
}

/**
 * 创建订单
 * POST /api/orders/create
 * body: { productId, buyerId, buyerUsername }
 */
router.post('/create', (req: Request, res: Response): void => {
  try {
    const { productId } = req.body || {}
    const session = req.session
    const buyerId = session?.userId ?? req.body?.buyerId ?? null
    const buyerUsername = session?.username ?? req.body?.buyerUsername ?? null

    if (!productId) {
      res.status(400).json({ success: false, message: '缺少商品ID' })
      return
    }
    if (!buyerUsername) {
      res.status(401).json({ success: false, message: '请先登录后再购买' })
      return
    }

    const product = db.prepare('SELECT * FROM products WHERE id = ? AND status = ?').get(
      productId,
      'active',
    ) as ProductRow | undefined

    if (!product) {
      res.status(404).json({ success: false, message: '商品不存在或已下架' })
      return
    }

    if (product.username === buyerUsername) {
      res.status(400).json({ success: false, message: '不能购买自己的商品' })
      return
    }

    const orderNo = genOrderNo()

    db.prepare(
      `INSERT INTO orders (order_no, product_id, product_name, price, buyer_id, buyer_username, seller_username, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    ).run(
      orderNo,
      product.id,
      product.name,
      product.price,
      buyerId,
      buyerUsername,
      product.username,
    )

    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as OrderRow

    res.json({ success: true, order })
  } catch (err) {
    console.error('[创建订单失败]', err)
    res.status(500).json({ success: false, message: '创建订单失败' })
  }
})

/**
 * H5支付（微信H5支付 mweb_url）
 * POST /api/payment/h5
 * body: { orderNo }
 *
 * 真实环境流程：
 * 1. 调用微信统一下单API（https://api.mch.weixin.qq.com/pay/unifiedorder）
 * 2. trade_type=MWEB，获取 mweb_url
 * 3. 返回 mweb_url 给前端，前端跳转拉起微信支付
 *
 * 当前为模拟支付：直接将订单标记为已支付
 */
router.post('/h5', (req: Request, res: Response): void => {
  try {
    const { orderNo } = req.body || {}
    if (!orderNo) {
      res.status(400).json({ success: false, message: '缺少订单号' })
      return
    }

    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as
      | OrderRow
      | undefined

    if (!order) {
      res.status(404).json({ success: false, message: '订单不存在' })
      return
    }

    if (order.status !== 'pending') {
      res.status(400).json({ success: false, message: `订单状态异常: ${order.status}` })
      return
    }

    // ===== 真实微信H5支付（需要配置 .env 后取消注释） =====
    // if (WX_APPID && WX_MCHID && WX_API_KEY) {
    //   const nonceStr = crypto.randomBytes(16).toString('hex')
    //   const body = `商品购买-${order.product_name}`
    //   const outTradeNo = order.order_no
    //   const totalFee = Math.round(order.price * 100) // 单位：分
    //   const spbillCreateIp = req.ip || '127.0.0.1'
    //   const notifyUrl = WX_NOTIFY_URL
    //
    //   // 构造统一下单请求参数
    //   const params: Record<string, string> = {
    //     appid: WX_APPID,
    //     mch_id: WX_MCHID,
    //     nonce_str: nonceStr,
    //     body,
    //     out_trade_no: outTradeNo,
    //     total_fee: String(totalFee),
    //     spbill_create_ip: spbillCreateIp,
    //     notify_url: notifyUrl,
    //     trade_type: 'MWEB',
    //   }
    //
    //   // 生成签名
    //   const sortedKeys = Object.keys(params).sort()
    //   const signStr = sortedKeys.map(k => `${k}=${params[k]}`).join('&') + `&key=${WX_API_KEY}`
    //   const sign = crypto.createHash('md5').update(signStr).digest('hex').toUpperCase()
    //   params.sign = sign
    //
    //   // 构造XML
    //   const xml = Object.entries(params).map(([k, v]) => `<${k}><![CDATA[${v}]]></${k}>`).join('') + `<sign><![CDATA[${sign}]]></sign>`
    //
    //   const response = await fetch('https://api.mch.weixin.qq.com/pay/unifiedorder', {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/xml' },
    //     body: xml,
    //   })
    //   const xmlText = await response.text()
    //   // 解析返回的 mweb_url
    //   const mwebUrlMatch = xmlText.match(/<mweb_url><!\[CDATA\[(.+?)\]\]><\/mweb_url>/)
    //   if (mwebUrlMatch) {
    //     res.json({ success: true, mwebUrl: mwebUrlMatch[1], orderNo })
    //     return
    //   }
    //   res.status(500).json({ success: false, message: '微信支付下单失败' })
    //   return
    // }

    // ===== 模拟支付（未配置微信支付时使用） =====
    const transactionId = `MOCK${Date.now()}${Math.floor(Math.random() * 1000)}`
    db.prepare(
      `UPDATE orders SET status = 'paid', pay_method = 'mock_h5', transaction_id = ?, paid_at = datetime('now') WHERE order_no = ?`,
    ).run(transactionId, orderNo)

    res.json({
      success: true,
      message: '支付成功（模拟）',
      orderNo,
      transactionId,
      // 真实环境返回 mwebUrl 而非直接支付成功
      // mwebUrl: 'https://wx.tenpay.com/cgi-bin/mmpayweb-bin/checkmweb?prepay_id=xxx'
    })
  } catch (err) {
    console.error('[H5支付失败]', err)
    res.status(500).json({ success: false, message: '支付失败' })
  }
})

/**
 * 微信支付异步回调
 * POST /api/payment/notify
 * 微信服务器在用户支付成功后调用此接口
 */
router.post('/notify', (req: Request, res: Response): void => {
  try {
    // 真实环境：解析微信发来的XML，验证签名，提取订单号和交易号
    // const xml = req.body
    // 解析出 out_trade_no 和 transaction_id
    // 验签后更新订单状态

    // 模拟：直接返回成功
    res.json({ return_code: 'SUCCESS', return_msg: 'OK' })
  } catch (err) {
    console.error('[支付回调失败]', err)
    res.json({ return_code: 'FAIL', return_msg: '处理失败' })
  }
})

/**
 * 查询订单状态
 * GET /api/orders/:orderNo
 */
router.get('/:orderNo', (req: Request, res: Response): void => {
  const orderNo = req.params.orderNo
  const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as
    | OrderRow
    | undefined
  if (!order) {
    res.status(404).json({ success: false, message: '订单不存在' })
    return
  }
  res.json({ success: true, order })
})

/**
 * 我的订单列表
 * GET /api/orders/my/list?username=xxx
 */
router.get('/my/list', (req: Request, res: Response): void => {
  const username = req.query.username as string
  const session = req.session
  const buyerUsername = username || session?.username || ''

  if (!buyerUsername) {
    res.status(400).json({ success: false, message: '缺少用户名' })
    return
  }

  const orders = db
    .prepare('SELECT * FROM orders WHERE buyer_username = ? ORDER BY created_at DESC')
    .all(buyerUsername) as OrderRow[]

  res.json({ success: true, orders })
})

/**
 * 交易完成（管理员）
 * POST /api/orders/complete/:orderNo
 * 将订单标记为完成，转移到出售记录表，并从订单表删除
 */
router.post('/complete/:orderNo', (req: Request, res: Response): void => {
  try {
    const orderNo = req.params.orderNo
    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as OrderRow | undefined

    if (!order) {
      res.status(404).json({ success: false, message: '订单不存在' })
      return
    }

    if (order.status !== 'paid') {
      res.status(400).json({ success: false, message: '只有已支付的订单才能完成交易' })
      return
    }

    db.prepare(
      `INSERT INTO sale_records (order_no, product_id, product_name, price, buyer_id, buyer_username, seller_username, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
    ).run(
      order.order_no,
      order.product_id,
      order.product_name,
      order.price,
      order.buyer_id,
      order.buyer_username,
      order.seller_username,
      order.created_at,
    )

    db.prepare('DELETE FROM orders WHERE order_no = ?').run(orderNo)

    res.json({ success: true, message: '交易完成，订单已转移到出售记录' })
  } catch (err) {
    console.error('[交易完成失败]', err)
    res.status(500).json({ success: false, message: '交易完成失败' })
  }
})

/**
 * 获取所有订单列表（管理员）
 * GET /api/orders/admin/list
 */
router.get('/admin/list', (_req: Request, res: Response): void => {
  try {
    const orders = db.prepare(
      'SELECT * FROM orders ORDER BY created_at DESC',
    ).all() as OrderRow[]
    res.json({ success: true, orders })
  } catch (err) {
    console.error('[获取订单列表失败]', err)
    res.status(500).json({ success: false, message: '获取订单列表失败' })
  }
})

/**
 * 删除订单（管理员）
 * DELETE /api/orders/admin/:orderNo
 * 删除订单及其关联的订单聊天记录
 */
router.delete('/admin/:orderNo', (req: Request, res: Response): void => {
  try {
    const orderNo = req.params.orderNo
    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as OrderRow | undefined

    if (!order) {
      res.status(404).json({ success: false, message: '订单不存在' })
      return
    }

    // 删除订单聊天会话及消息
    const sessions = db.prepare(
      'SELECT id FROM order_chat_sessions WHERE order_no = ?'
    ).all(orderNo) as { id: number }[]
    for (const s of sessions) {
      db.prepare('DELETE FROM order_chat_messages WHERE session_id = ?').run(s.id)
    }
    db.prepare('DELETE FROM order_chat_sessions WHERE order_no = ?').run(orderNo)

    // 删除订单
    db.prepare('DELETE FROM orders WHERE order_no = ?').run(orderNo)

    res.json({ success: true, message: '订单已删除' })
  } catch (err) {
    console.error('[删除订单失败]', err)
    res.status(500).json({ success: false, message: '删除订单失败' })
  }
})

/**
 * 获取出售记录列表（管理员）
 * GET /api/orders/sale/list
 */
router.get('/sale/list', (_req: Request, res: Response): void => {
  try {
    const records = db.prepare(
      'SELECT * FROM sale_records ORDER BY completed_at DESC',
    ).all() as {
      id: number
      order_no: string
      product_id: number
      product_name: string
      price: number
      buyer_id: number | null
      buyer_username: string
      seller_username: string
      created_at: string
      completed_at: string
    }[]
    res.json({ success: true, records })
  } catch (err) {
    console.error('[获取出售记录失败]', err)
    res.status(500).json({ success: false, message: '获取出售记录失败' })
  }
})

export default router
