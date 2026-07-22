/**
 * 首页
 * - 顶部 Hero 标语
 * - 分类筛选（代练/陪玩）
 * - 商品列表（红色垃圾桶删除）
 * - 热门推荐位（保留功能位但内容为空）
 */
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import ProductCard from '@/components/ProductCard'
import CustomerServiceWidget from '@/components/CustomerServiceWidget'
import InstallBanner from '@/components/InstallBanner'
import { productApi, type Product } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { Shield, Zap, Sparkles, Flame, Search } from 'lucide-react'

type Category = '全部' | '代练' | '陪玩'

export default function Home() {
  const { isLoggedIn, user } = useAuthStore()
  const [category, setCategory] = useState<Category>('全部')
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const loadProducts = async () => {
    setLoading(true)
    try {
      const res = await productApi.list(category === '全部' ? undefined : category)
      setProducts(res.products || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category])

  const handleDelete = async (id: number) => {
    try {
      await productApi.remove(id)
      setProducts((prev) => prev.filter((p) => p.id !== id))
    } catch (e) {
      alert((e as Error).message)
    }
  }

  const handleToggleList = async (
    id: number,
    currentStatus: 'active' | 'unlisted',
  ) => {
    try {
      if (currentStatus === 'active') {
        await productApi.unlist(id)
      } else {
        await productApi.relist(id)
      }
      // 从首页列表移除（下架）或刷新该商品（重新上架）
      setProducts((prev) =>
        currentStatus === 'active'
          ? prev.filter((p) => p.id !== id)
          : prev.map((p) => (p.id === id ? { ...p, status: 'active' } : p)),
      )
    } catch (e) {
      alert((e as Error).message)
    }
  }

  return (
    <div className="space-bg min-h-screen relative">
      <div className="relative z-10">
        <InstallBanner />
        <Navbar />

        {/* Hero 区 */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass mb-6 animate-fade-in-up">
              <Sparkles className="w-4 h-4 text-neon-cyan" />
              <span className="text-xs text-neon-cyan font-mono tracking-wider">
                OUT-OF-CONTROL EVOLUTION PLATFORM
              </span>
            </div>

            <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl mb-4 animate-fade-in-up">
              <span className="neon-text-cyan">归衡游戏</span>
            </h1>

            <p className="text-zinc-300 text-sm sm:text-base mb-2 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              交易首选平台
            </p>

            <p className="text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              归衡游戏专业、失控进化服务平台、代练一站式服务、安全交易有保障
            </p>

            {/* 特性徽章 */}
            <div className="flex flex-wrap justify-center gap-3 mt-8 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-md text-xs text-zinc-300">
                <Shield className="w-3.5 h-3.5 text-neon-green" />
                安全交易
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-md text-xs text-zinc-300">
                <Zap className="w-3.5 h-3.5 text-neon-yellow" />
                极速响应
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-md text-xs text-zinc-300">
                <Sparkles className="w-3.5 h-3.5 text-neon-purple" />
                专业服务
              </div>
            </div>
          </div>
        </section>

        {/* 热门推荐位 - 保留功能但内容为空 */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <div className="glass rounded-xl p-5 border-dashed border border-neon-cyan/20">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-4 h-4 text-neon-yellow" />
              <h2 className="text-sm font-medium text-zinc-400">热门推荐</h2>
            </div>
            <p className="text-zinc-600 text-xs">暂无推荐内容</p>
          </div>
        </section>

        {/* 商品列表区 */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h2 className="font-display font-bold text-2xl text-zinc-100">
              <span className="neon-text-cyan">全部</span>商品
            </h2>

            {/* 分类筛选 */}
            <div className="flex items-center gap-1 p-1 glass rounded-lg">
              {(['全部', '代练', '陪玩'] as Category[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                    category === c
                      ? 'neon-btn-cyan'
                      : 'text-zinc-400 hover:text-neon-cyan'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* 商品网格 */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="glass rounded-lg p-4 h-56 animate-pulse"
                  style={{ animationDelay: `${i * 0.05}s` }}
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="glass rounded-xl p-12 text-center">
              <Search className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-400 mb-2">暂无{category === '全部' ? '' : category}商品</p>
              <p className="text-zinc-600 text-sm">
                {isLoggedIn ? '商品由平台统一上架，可联系管理员处理' : '登录后查看更多商品'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((p) => {
                const canManage =
                  isLoggedIn && !!user?.username && p.username === user.username
                return (
                  <ProductCard
                    key={p.id}
                    product={p}
                    canDelete={canManage}
                    onDelete={handleDelete}
                    onToggleList={canManage ? handleToggleList : undefined}
                  />
                )
              })}
            </div>
          )}
        </section>

        {/* 底部 */}
        <footer className="border-t border-neon-cyan/10 py-6 text-center">
          <p className="text-zinc-500 text-xs">
            归衡游戏 © 2026 | 失控进化专业服务平台 | 联系邮箱：2120790851@qq.com
          </p>
        </footer>
      </div>

      <CustomerServiceWidget />
    </div>
  )
}
