import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { paymentApi, orderApi, type Order } from '@/lib/api'
import {
  ArrowLeft,
  QrCode,
  Upload,
  CheckCircle2,
  Clock,
  Loader2,
  X,
} from 'lucide-react'

export default function Payment() {
  const navigate = useNavigate()
  const { orderNo } = useParams<{ orderNo: string }>()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [order, setOrder] = useState<Order | null>(null)
  const [qrcode, setQrcode] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadedImage, setUploadedImage] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!orderNo) {
      navigate('/', { replace: true })
      return
    }
    loadData()
  }, [orderNo, navigate])

  const loadData = async () => {
    setLoading(true)
    try {
      const [orderRes, qrcodeRes] = await Promise.all([
        orderApi.get(orderNo!),
        paymentApi.getQrcode(),
      ])
      if (orderRes.success && orderRes.order) {
        setOrder(orderRes.order)
        setUploadedImage(orderRes.order.payment_screenshot)
      }
      if (qrcodeRes.success) {
        setQrcode(qrcodeRes.qrcode)
      }
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('图片过大，请选择小于 5MB 的图片')
      return
    }
    try {
      setUploading(true)
      const dataUrl = await readFileAsDataURL(file)
      const res = await paymentApi.uploadScreenshot(orderNo!, dataUrl)
      if (res.success) {
        setUploadedImage(dataUrl)
        setMessage(res.message)
        await loadData()
      } else {
        setMessage(res.message || '上传失败')
      }
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const getStatusText = () => {
    switch (order.status) {
      case 'pending':
        return { text: '待支付', color: 'text-neon-yellow', icon: Clock }
      case 'verifying':
        return { text: '待确认', color: 'text-neon-purple', icon: Clock }
      case 'paid':
        return { text: '交易中', color: 'text-neon-green', icon: CheckCircle2 }
      case 'cancelled':
        return { text: '已取消', color: 'text-neon-red', icon: X }
      default:
        return { text: order.status, color: 'text-zinc-400', icon: Clock }
    }
  }

  if (loading) {
    return (
      <div className="space-bg min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-neon-cyan animate-spin" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="space-bg min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400">订单不存在</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 px-4 py-2 rounded-lg neon-btn-cyan"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  const statusInfo = getStatusText()
  const StatusIcon = statusInfo.icon

  return (
    <div className="space-bg min-h-screen">
      <div className="max-w-md mx-auto px-4 py-6">
        <button
          onClick={() => navigate('/profile')}
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-neon-cyan transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回我的主页
        </button>

        <div className="glass rounded-2xl border border-neon-cyan/20 overflow-hidden">
          <div className="p-6 border-b border-neon-cyan/10 bg-neon-cyan/5">
            <div className="flex items-center justify-between mb-4">
              <h1 className="font-display text-xl font-bold text-zinc-100">
                微信支付
              </h1>
              <span className={`inline-flex items-center gap-1 text-sm ${statusInfo.color}`}>
                <StatusIcon className="w-4 h-4" />
                {statusInfo.text}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">商品名称</span>
                <span className="text-zinc-200">{order.product_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">订单编号</span>
                <span className="text-zinc-200 font-mono text-xs">{order.order_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">卖家</span>
                <span className="text-zinc-200">{order.seller_username}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-neon-cyan/10">
                <span className="text-zinc-500">应付金额</span>
                <span className="text-neon-cyan font-bold text-xl">¥{order.price.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="text-center mb-4">
              <QrCode className="w-5 h-5 text-neon-cyan mx-auto mb-2" />
              <p className="text-sm text-zinc-300">请使用微信扫码支付</p>
            </div>

            {qrcode ? (
              <div className="bg-white rounded-xl p-4 mb-4">
                <img
                  src={qrcode}
                  alt="收款码"
                  className="w-full max-w-[200px] mx-auto rounded-lg"
                  onError={(e) => {
                    const t = e.target as HTMLImageElement
                    t.style.display = 'none'
                  }}
                />
              </div>
            ) : (
              <div className="bg-zinc-800/50 rounded-xl p-8 mb-4 text-center">
                <p className="text-zinc-500 text-sm">收款码暂未设置</p>
                <p className="text-zinc-600 text-xs mt-1">请联系管理员设置收款码</p>
              </div>
            )}

            {order.status === 'pending' && (
              <div className="space-y-3">
                <div className="glass rounded-lg p-4 border border-neon-purple/30">
                  <p className="text-sm text-zinc-300 mb-3">支付完成后，请上传付款截图</p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full py-2.5 rounded-lg bg-neon-purple/20 hover:bg-neon-purple/30 text-neon-purple border border-neon-purple/40 font-medium text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        上传中...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        上传付款截图
                      </>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
            )}

            {order.status === 'verifying' && (
              <div className="glass rounded-lg p-4 border border-neon-purple/30">
                <p className="text-sm text-neon-purple mb-3">付款截图已上传，等待管理员确认</p>
                {uploadedImage && (
                  <div className="mt-3">
                    <p className="text-xs text-zinc-500 mb-2">上传的截图</p>
                    <img
                      src={uploadedImage}
                      alt="付款截图"
                      className="w-full rounded-lg max-h-[200px] object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            {order.status === 'paid' && (
              <div className="glass rounded-lg p-4 border border-neon-green/30 text-center">
                <CheckCircle2 className="w-8 h-8 text-neon-green mx-auto mb-2" />
                <p className="text-sm text-neon-green">支付已确认，交易进行中</p>
              </div>
            )}

            {message && (
              <p className={`text-xs mt-3 text-center ${message.includes('失败') ? 'text-neon-red' : 'text-neon-green'}`}>
                {message}
              </p>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-zinc-600 mt-6">
          如有问题，请联系客服
        </p>
      </div>
    </div>
  )
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}