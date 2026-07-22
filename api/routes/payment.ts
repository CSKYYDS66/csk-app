import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/qrcode', (_req: Request, res: Response): void => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('wechat_pay_qrcode') as { value: string } | undefined
  const qrcode = row?.value || ''
  res.json({ success: true, qrcode })
})

router.post('/qrcode', (req: Request, res: Response): void => {
  try {
    const { qrcode } = req.body || {}
    if (!qrcode) {
      res.status(400).json({ success: false, message: '请上传收款码图片' })
      return
    }
    if (qrcode.length > 10 * 1024 * 1024) {
      res.status(400).json({ success: false, message: '图片太大（最大10MB）' })
      return
    }
    const row = db.prepare('SELECT key FROM settings WHERE key = ?').get('wechat_pay_qrcode')
    if (row) {
      db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(qrcode, 'wechat_pay_qrcode')
    } else {
      db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('wechat_pay_qrcode', qrcode)
    }
    res.json({ success: true, message: '收款码已更新' })
  } catch (e) {
    console.error('[设置收款码失败]', e)
    res.status(500).json({ success: false, message: '设置失败' })
  }
})

router.post('/screenshot/:orderNo', (req: Request, res: Response): void => {
  try {
    const orderNo = req.params.orderNo
    const { image } = req.body || {}

    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo)
    if (!order) {
      res.status(404).json({ success: false, message: '订单不存在' })
      return
    }

    if (!image) {
      res.status(400).json({ success: false, message: '请上传付款截图' })
      return
    }

    if (image.length > 5 * 1024 * 1024) {
      res.status(400).json({ success: false, message: '图片太大（最大5MB）' })
      return
    }

    db.prepare('UPDATE orders SET payment_screenshot = ?, status = ? WHERE order_no = ?').run(image, 'verifying', orderNo)
    res.json({ success: true, message: '付款截图已上传，等待管理员确认' })
  } catch (e) {
    console.error('[上传付款截图失败]', e)
    res.status(500).json({ success: false, message: '上传失败' })
  }
})

router.post('/confirm/:orderNo', (req: Request, res: Response): void => {
  try {
    const orderNo = req.params.orderNo
    const order = db.prepare('SELECT * FROM orders WHERE order_no = ?').get(orderNo) as { status: string } | undefined

    if (!order) {
      res.status(404).json({ success: false, message: '订单不存在' })
      return
    }

    if (order.status !== 'verifying') {
      res.status(400).json({ success: false, message: '订单状态不是待确认' })
      return
    }

    const transactionId = `MANUAL${Date.now()}`
    db.prepare(
      `UPDATE orders SET status = 'paid', pay_method = 'wechat_qrcode', transaction_id = ?, paid_at = datetime('now') WHERE order_no = ?`
    ).run(transactionId, orderNo)

    res.json({ success: true, message: '已确认到账，订单标记为已支付' })
  } catch (e) {
    console.error('[确认到账失败]', e)
    res.status(500).json({ success: false, message: '确认失败' })
  }
})

export default router
