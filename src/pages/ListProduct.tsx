/**
 * 上架商品页
 * - 商品名称（限 30 字）
 * - 价格（标"价格"）
 * - 分类（代练/陪玩）
 * - 描述（限 100 字）
 * - 数据自动实时存储（草稿 + 落库）
 * - 无实时预览功能
 */
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { productApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import Navbar from '@/components/Navbar'
import CustomerServiceWidget from '@/components/CustomerServiceWidget'
import { ArrowLeft, Upload, CheckCircle2, Loader2, Save, AlertCircle } from 'lucide-react'

const NAME_MAX = 30
const DESC_MAX = 100
const DRAFT_KEY = 'guiheng-list-draft'

type Category = '代练' | '陪玩'

export default function ListProduct() {
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuthStore()

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState<Category>('代练')
  const [description, setDescription] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 未登录跳转
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
    }
  }, [isLoggedIn, navigate])

  // 加载草稿
  useEffect(() => {
    const draft = localStorage.getItem(DRAFT_KEY)
    if (draft) {
      try {
        const parsed = JSON.parse(draft)
        if (parsed.name) setName(parsed.name)
        if (parsed.price) setPrice(parsed.price)
        if (parsed.category) setCategory(parsed.category)
        if (parsed.description) setDescription(parsed.description)
      } catch {
        // ignore
      }
    }
  }, [])

  // 自动实时存储草稿（每次输入变更后 800ms 保存）
  useEffect(() => {
    if (draftTimer.current) clearTimeout(draftTimer.current)
    draftTimer.current = setTimeout(() => {
      if (name || price || description) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, price, category, description }))
        setDraftSaved(true)
        setTimeout(() => setDraftSaved(false), 1500)
      }
    }, 800)
    return () => {
      if (draftTimer.current) clearTimeout(draftTimer.current)
    }
  }, [name, price, category, description])

  const nameValid = name.length > 0 && name.length <= NAME_MAX
  const priceNum = Number(price)
  const priceValid = price !== '' && !isNaN(priceNum) && priceNum >= 0
  const descValid = description.length <= DESC_MAX
  const formValid = nameValid && priceValid && descValid

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!user || !user.username) {
      setError('请先登录')
      return
    }
    if (!nameValid) {
      setError('商品名称不能为空且不能超过 30 字')
      return
    }
    if (!priceValid) {
      setError('价格必须为非负数字')
      return
    }
    if (!descValid) {
      setError('商品描述不能超过 100 字')
      return
    }

    setSubmitting(true)
    // 先确保后端 users 表有该账号（避免外键/缺用户信息）
    try {
      await productApi.ensureUser(user.username)
    } catch (e) {
      // 兜底接口失败不影响主流程（POST /api/products 内部还有兜底）
      console.warn('[上架] ensureUser 失败，将在后端 POST 内部兜底：', e)
    }
    try {
      // 始终把当前登录用户的 id 与 username 一起带上后端
      const userId =
        typeof user.id === 'number' && !Number.isNaN(user.id) && user.id > 0
          ? user.id
          : 0
      await productApi.create({
        name: name.trim(),
        price: priceNum,
        category,
        description: description.trim(),
        userId,
        username: user.username,
      })
      // 上架成功 · 落库完成
      localStorage.removeItem(DRAFT_KEY)
      setSuccess('上架成功！商品已保存。即将跳转到首页...')
      setTimeout(() => navigate('/'), 1200)
    } catch (e) {
      // 友好错误：如果后端仍然反馈用户信息缺失，提示用户重新登录
      const msg = (e as Error).message || ''
      if (msg.includes('用户信息缺失') || msg.includes('请先登录')) {
        setError('登录状态已失效，请重新登录后再上架')
      } else {
        setError(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!isLoggedIn || !user || !user.username) return null

  return (
    <div className="space-bg min-h-screen relative">
      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 返回 */}
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-neon-cyan transition mb-4 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Link>

          {/* 标题 */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-1">
              <Upload className="w-5 h-5 text-neon-cyan" />
              <h1 className="font-display font-bold text-2xl text-zinc-100">上架商品</h1>
              {draftSaved && (
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-neon-green animate-fade-in-up">
                  <Save className="w-3 h-3" />
                  草稿已自动保存
                </span>
              )}
            </div>
            <p className="text-zinc-500 text-xs">
              仅支持文字输入 · 数据自动实时存储 · 服务分类：代练 / 陪玩
            </p>
          </div>

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="glass-strong rounded-xl p-6 space-y-5">
            {/* 商品名称 */}
            <div>
              <label className="flex items-center justify-between text-xs text-zinc-400 mb-1.5">
                <span>商品名称</span>
                <span className={`font-mono ${name.length > NAME_MAX ? 'text-neon-red' : 'text-zinc-600'}`}>
                  {name.length} / {NAME_MAX}
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, NAME_MAX + 5))}
                placeholder="例如：失控进化段位代练 黄金→钻石"
                maxLength={NAME_MAX + 5}
                className="w-full px-3 py-2.5 rounded-md neon-input text-sm"
              />
              {name.length > NAME_MAX && (
                <p className="text-[11px] text-neon-red mt-1">已超出 {NAME_MAX} 字限制</p>
              )}
            </div>

            {/* 价格 */}
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">价格</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neon-cyan font-semibold">¥</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3 py-2.5 rounded-md neon-input text-sm"
                />
              </div>
            </div>

            {/* 分类 */}
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">商品分类</label>
              <div className="grid grid-cols-2 gap-2">
                {(['代练', '陪玩'] as Category[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`py-2.5 rounded-md text-sm font-medium transition border ${
                      category === c
                        ? c === '代练'
                          ? 'bg-neon-cyan/15 border-neon-cyan text-neon-cyan shadow-neon-cyan'
                          : 'bg-neon-purple/15 border-neon-purple text-neon-purple shadow-neon-purple'
                        : 'border-neon-cyan/20 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* 描述 */}
            <div>
              <label className="flex items-center justify-between text-xs text-zinc-400 mb-1.5">
                <span>商品描述</span>
                <span className={`font-mono ${description.length > DESC_MAX ? 'text-neon-red' : 'text-zinc-600'}`}>
                  {description.length} / {DESC_MAX}
                </span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, DESC_MAX + 5))}
                placeholder="详细介绍您的服务内容、范围、时长等"
                rows={4}
                maxLength={DESC_MAX + 5}
                className="w-full px-3 py-2.5 rounded-md neon-input text-sm resize-none"
              />
              {description.length > DESC_MAX && (
                <p className="text-[11px] text-neon-red mt-1">已超出 {DESC_MAX} 字限制</p>
              )}
            </div>

            {/* 提示 */}
            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-red/10 border border-neon-red/30 text-neon-red text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-green/10 border border-neon-green/30 text-neon-green text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* 提交 */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={!formValid || submitting}
                className="flex-1 py-3 rounded-md neon-btn-cyan font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    上架中...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    确认上架
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setName(''); setPrice(''); setDescription(''); setCategory('代练')
                  localStorage.removeItem(DRAFT_KEY)
                }}
                className="px-5 py-3 rounded-md neon-btn-ghost font-medium text-sm"
              >
                清空
              </button>
            </div>
          </form>

          {/* 底部说明 */}
          <p className="text-center text-zinc-600 text-xs mt-6">
            归衡游戏 · 仅支持文字商品 · 联系邮箱 2120790851@qq.com
          </p>
        </div>
      </div>

      <CustomerServiceWidget />
    </div>
  )
}
