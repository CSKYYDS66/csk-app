import { useState, useEffect } from 'react'
import { Search, Eye, Trash2, ArrowUpCircle, ArrowDownCircle, Filter, Upload, Loader2, X } from 'lucide-react'
import { productApi, type Product } from '../lib/api'

type Category = '代练' | '陪玩'
const NAME_MAX = 30
const DESC_MAX = 100

export default function Products() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const [showCreate, setShowCreate] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createPrice, setCreatePrice] = useState('')
  const [createCategory, setCreateCategory] = useState<Category>('代练')
  const [createDesc, setCreateDesc] = useState('')
  const [createError, setCreateError] = useState('')
  const [createSubmitting, setCreateSubmitting] = useState(false)

  useEffect(() => {
    loadProducts()
  }, [])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const res = await productApi.getAllProducts()
      if (res.success && res.data) {
        setProducts(res.data)
      }
    } catch (err) {
      console.error('加载商品失败', err)
    } finally {
      setLoading(false)
    }
  }


  const handleUnlist = async (id: number) => {
    if (!confirm('确定要下架该商品吗？')) return
    try {
      const res = await productApi.unlistProduct(id)
      if (res.success) {
        setProducts(prev => prev.map(p =>
          p.id === id ? { ...p, status: 'unlisted' } : p
        ))
      }
    } catch {
      alert('操作失败')
    }
  }

  const handleRelist = async (id: number) => {
    try {
      const res = await productApi.relistProduct(id)
      if (res.success) {
        setProducts(prev => prev.map(p =>
          p.id === id ? { ...p, status: 'active' } : p
        ))
      }
    } catch {
      alert('操作失败')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该商品吗？此操作不可恢复。')) return
    try {
      const res = await productApi.deleteProduct(id)
      if (res.success) {
        setProducts(prev => prev.filter(p => p.id !== id))
      }
    } catch {
      alert('删除失败')
    }
  }

  const openCreate = () => {
    setCreateName('')
    setCreatePrice('')
    setCreateCategory('代练')
    setCreateDesc('')
    setCreateError('')
    setShowCreate(true)
  }

  const closeCreate = () => {
    if (createSubmitting) return
    setShowCreate(false)
  }

  const submitCreate = async () => {
    setCreateError('')

    const name = createName.trim()
    const priceNum = Number(createPrice)
    const desc = createDesc.trim()

    const adminUser =
      typeof window !== 'undefined' ? localStorage.getItem('admin_user') || '' : ''
    if (!adminUser) {
      setCreateError('管理员登录态异常，请重新登录后再上架')
      return
    }
    if (!name) {
      setCreateError('商品名称不能为空')
      return
    }
    if (name.length > NAME_MAX) {
      setCreateError(`商品名称不能超过 ${NAME_MAX} 字`)
      return
    }
    if (createPrice === '' || isNaN(priceNum) || priceNum < 0) {
      setCreateError('价格必须为非负数字')
      return
    }
    if (desc.length > DESC_MAX) {
      setCreateError(`商品描述不能超过 ${DESC_MAX} 字`)
      return
    }

    setCreateSubmitting(true)
    try {
      const res = await productApi.createProduct({
        name,
        price: priceNum,
        category: createCategory,
        description: desc,
        username: adminUser,
      })
      if (res.success) {
        setShowCreate(false)
        await loadProducts()
      } else {
        setCreateError(res.message || '上架失败')
      }
    } catch (e) {
      setCreateError((e as Error).message || '上架失败')
    } finally {
      setCreateSubmitting(false)
    }
  }

  // 筛选
  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        p.username.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = categoryFilter === 'all' || p.category === categoryFilter
    const matchStatus = statusFilter === 'all' || p.status === statusFilter
    return matchSearch && matchCategory && matchStatus
  })

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">商品管理</h2>
          <p className="text-gray-500 text-sm mt-1">管理平台所有商品，支持上下架和删除操作</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-500">
            共 <span className="font-semibold text-gray-900">{filteredProducts.length}</span> 件商品
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Upload size={16} />
            上架商品
          </button>
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="card p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* 搜索框 */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="搜索商品名称或发布者..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          {/* 分类筛选 */}
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field w-32"
            >
              <option value="all">全部分类</option>
              <option value="代练">代练</option>
              <option value="陪玩">陪玩</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-32"
            >
              <option value="all">全部状态</option>
              <option value="active">上架中</option>
              <option value="unlisted">已下架</option>
            </select>
          </div>
        </div>
      </div>

      {/* 商品列表 */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">加载中...</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-6 py-3 font-medium">商品信息</th>
                  <th className="px-6 py-3 font-medium">分类</th>
                  <th className="px-6 py-3 font-medium">价格</th>
                  <th className="px-6 py-3 font-medium">发布者</th>
                  <th className="px-6 py-3 font-medium">状态</th>
                  <th className="px-6 py-3 font-medium">发布时间</th>
                  <th className="px-6 py-3 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{product.name}</p>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                          {product.description || '暂无描述'}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`badge ${
                        product.category === '代练'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}>
                        {product.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-emerald-600 font-semibold">¥{product.price}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {product.username}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`badge ${
                        product.status === 'active' ? 'badge-success' : 'badge-secondary'
                      }`}>
                        {product.status === 'active' ? '上架中' : '已下架'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {product.created_at}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {product.status === 'active' ? (
                          <button
                            onClick={() => handleUnlist(product.id)}
                            className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="下架"
                          >
                            <ArrowDownCircle size={18} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleRelist(product.id)}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="重新上架"
                          >
                            <ArrowUpCircle size={18} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="删除"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-gray-400">
                      <Eye size={40} className="mx-auto mb-3 opacity-50" />
                      <p>暂无符合条件的商品</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeCreate}
        >
          <div
            className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeCreate}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-700"
              title="关闭"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Upload className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-semibold">上架商品</h3>
            </div>
            <p className="text-xs text-gray-400 mb-5">
              填写名称、价格、分类与描述后，点击确认上架。
            </p>

            <div className="space-y-4">
              <div>
                <label className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>1. 商品名称</span>
                  <span
                    className={`font-mono ${
                      createName.length > NAME_MAX ? 'text-red-500' : 'text-gray-400'
                    }`}
                  >
                    {createName.length} / {NAME_MAX}
                  </span>
                </label>
                <input
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value.slice(0, NAME_MAX + 5))}
                  maxLength={NAME_MAX + 5}
                  placeholder="例如：失控进化段位代练 黄金→钻石"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">2. 价格</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 font-semibold">
                    ¥
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={createPrice}
                    onChange={(e) => setCreatePrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">3. 分类</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['代练', '陪玩'] as Category[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCreateCategory(c)}
                      className={`py-2 rounded-md text-sm font-medium transition border ${
                        createCategory === c
                          ? c === '代练'
                            ? 'bg-blue-100 border-blue-500 text-blue-700'
                            : 'bg-purple-100 border-purple-500 text-purple-700'
                          : 'border-gray-300 text-gray-500 hover:border-gray-400'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>4. 商品描述</span>
                  <span
                    className={`font-mono ${
                      createDesc.length > DESC_MAX ? 'text-red-500' : 'text-gray-400'
                    }`}
                  >
                    {createDesc.length} / {DESC_MAX}
                  </span>
                </label>
                <textarea
                  value={createDesc}
                  onChange={(e) => setCreateDesc(e.target.value.slice(0, DESC_MAX + 5))}
                  maxLength={DESC_MAX + 5}
                  rows={4}
                  placeholder="详细介绍服务内容、范围、时长等"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              {createError && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                  {createError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={submitCreate}
                  disabled={createSubmitting}
                  className="flex-1 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                >
                  {createSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      上架中...
                    </>
                  ) : (
                    <>5. 确认上架</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeCreate}
                  disabled={createSubmitting}
                  className="px-4 py-2.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm disabled:opacity-50"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}