/**
 * 我的主页
 * - 左上角：头像 + 头像设置
 * - 商品管理栏目：我的购买（已购商品列表）
 */
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import CustomerServiceWidget from '@/components/CustomerServiceWidget'
import OrderChatWidget from '@/components/OrderChatWidget'
import { useAuthStore } from '@/store/auth'
import { userApi, orderApi, type UserProfile, type Order } from '@/lib/api'
import { useChat } from '@/context/ChatContext'
import {
  ArrowLeft,
  Camera,
  Package,
  ShoppingBag,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  MessageSquare,
  CreditCard,
} from 'lucide-react'

export default function MyProfile() {
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuthStore()
  const { openChat } = useChat()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [orderChat, setOrderChat] = useState<{ orderNo: string; productName: string } | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // 未登录直接跳登录页
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login', { replace: true })
    }
  }, [isLoggedIn, navigate])

  const loadProfile = async (uname: string) => {
    setLoadingProfile(true)
    try {
      const res = await userApi.getProfile(uname)
      setProfile(res.user)
    } catch (e) {
      setErrorMsg((e as Error).message)
    } finally {
      setLoadingProfile(false)
    }
  }

  const loadOrders = async (uname: string) => {
    setLoadingOrders(true)
    try {
      const res = await orderApi.myOrders(uname)
      setOrders(res.orders || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingOrders(false)
    }
  }

  useEffect(() => {
    if (user?.username) {
      loadProfile(user.username)
      loadOrders(user.username)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.username])

  // 头像上传：读取为 base64 后调用后端
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('图片过大，请选择小于 2MB 的图片')
      return
    }
    try {
      setUploadingAvatar(true)
      const dataUrl = await readFileAsDataURL(file)
      const res = await userApi.updateAvatar(dataUrl)
      setProfile((prev) =>
        prev ? { ...prev, avatar: res.avatar } : prev,
      )
    } catch (err) {
      alert((err as Error).message)
    } finally {
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const avatarUrl =
    profile?.avatar ||
    `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(
      profile?.username || user?.username || 'guest',
    )}`

  return (
    <div className="space-bg min-h-screen relative">
      <div className="relative z-10">
        <Navbar />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 返回 */}
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-neon-cyan transition mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>

          {/* 顶部：头像 + 用户信息 */}
          <section className="glass rounded-xl p-6 mb-8 border border-neon-cyan/20">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              {/* 头像（左上角） + 设置 */}
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-neon-cyan/40 bg-zinc-800">
                  <img
                    src={avatarUrl}
                    alt="头像"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const t = e.target as HTMLImageElement
                      t.src = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(
                        profile?.username || 'guest',
                      )}`
                    }}
                  />
                </div>
                {/* 设置头像按钮 */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  title="设置头像"
                  className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full neon-btn-cyan flex items-center justify-center shadow-lg disabled:opacity-60"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>

              {/* 用户名 + 注册时间 */}
              <div className="flex-1">
                {loadingProfile ? (
                  <div className="space-y-2">
                    <div className="h-6 w-40 bg-zinc-700/50 rounded animate-pulse" />
                    <div className="h-4 w-24 bg-zinc-700/50 rounded animate-pulse" />
                  </div>
                ) : (
                  <>
                    <h1 className="font-display text-2xl font-bold text-zinc-100 mb-1">
                      {profile?.username || user?.username}
                    </h1>
                    <p className="text-xs text-zinc-500 font-mono">
                      ID: {profile?.id ?? user?.id ?? '-'}
                    </p>
                    {profile?.created_at && (
                      <p className="text-xs text-zinc-500 mt-1">
                        注册时间：{profile.created_at}
                      </p>
                    )}
                    {errorMsg && (
                      <p className="text-xs text-neon-red mt-1">{errorMsg}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>

          {/* 商品管理栏目 */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Package className="w-5 h-5 text-neon-cyan" />
              <h2 className="font-display font-bold text-xl text-zinc-100">
                商品管理
              </h2>
            </div>

            {/* 子栏目：我的购买 */}
            <div className="glass rounded-xl border border-neon-cyan/20 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-neon-cyan/10 bg-neon-cyan/5">
                <ShoppingBag className="w-4 h-4 text-neon-cyan" />
                <h3 className="font-medium text-zinc-100">我的购买</h3>
                <span className="ml-auto text-xs text-zinc-500">
                  共 {orders.length} 笔订单
                </span>
              </div>

              {/* 订单列表 */}
              {loadingOrders ? (
                <div className="p-8 text-center text-zinc-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  加载中...
                </div>
              ) : orders.length === 0 ? (
                <div className="p-12 text-center">
                  <ShoppingBag className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 mb-1">暂无购买记录</p>
                  <Link
                    to="/"
                    className="text-xs text-neon-cyan hover:underline"
                  >
                    去首页逛逛 →
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-neon-cyan/5">
                  {orders.map((o) => (
                    <li
                      key={o.id}
                      className="px-5 py-4 flex items-center gap-4 hover:bg-neon-cyan/5 transition"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-zinc-100 font-medium truncate">
                          {o.product_name}
                        </p>
                        <p className="text-xs text-zinc-500 font-mono mt-0.5">
                          订单号：{o.order_no}
                        </p>
                        <p className="text-xs text-zinc-600 mt-0.5">
                          卖家：{o.seller_username} · 下单时间：{o.created_at}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setOrderChat({ orderNo: o.order_no, productName: o.product_name })}
                          className="p-2 rounded-md neon-btn-ghost hover:text-neon-cyan transition"
                          title="订单咨询"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        {o.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => navigate(`/payment/${o.order_no}`)}
                            className="p-2 rounded-md bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan border border-neon-cyan/40 transition"
                            title="去支付"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                        )}
                        <div className="text-right">
                          <p className="text-sm font-bold text-neon-cyan">
                            ¥{o.price.toFixed(2)}
                          </p>
                          <OrderStatusBadge status={o.status} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </main>

        <footer className="border-t border-neon-cyan/10 py-6 text-center">
          <p className="text-zinc-500 text-xs">
            归衡游戏 © 2026 | 失控进化专业服务平台
          </p>
        </footer>
      </div>

      <CustomerServiceWidget />

      {/* 订单聊天弹窗（独立于智能客服） */}
      {orderChat && (
        <OrderChatWidget
          orderNo={orderChat.orderNo}
          productName={orderChat.productName}
          onClose={() => setOrderChat(null)}
        />
      )}
    </div>
  )
}

function OrderStatusBadge({ status }: { status: string }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 mt-1 text-xs text-neon-green">
        <CheckCircle2 className="w-3 h-3" />
        交易中
      </span>
    )
  }
  if (status === 'verifying') {
    return (
      <span className="inline-flex items-center gap-1 mt-1 text-xs text-neon-purple">
        <Clock className="w-3 h-3" />
        待确认
      </span>
    )
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 mt-1 text-xs text-neon-red">
        <XCircle className="w-3 h-3" />
        已取消
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 mt-1 text-xs text-neon-yellow">
      <Clock className="w-3 h-3" />
      待支付
    </span>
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
