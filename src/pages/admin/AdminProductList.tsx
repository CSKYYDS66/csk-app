/**
 * 嵌入式后台 · 在售 / 已下架商品列表
 * 通过 status prop 切换拉取范围：
 *   status='active'   -> 在售商品
 *   status='unlisted' -> 已下架商品
 *   status='all'      -> 全部商品
 *
 * 数据源：/api/products?category=xxx  + /api/products/admin/all
 * 在售商品页内置「上架商品」入口：弹窗内填写名称 / 价格 / 分类 / 描述后确认上架。
 */
import { useEffect, useMemo, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { productApi, type Product } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { ArrowDownCircle, ArrowUpCircle, Trash2, Loader2, X, Upload } from 'lucide-react';

interface Props {
  status: 'active' | 'unlisted' | 'all';
  title: string;
  subtitle?: string;
}

type Category = '代练' | '陪玩';

export default function AdminProductList({ status, title, subtitle }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [busyId, setBusyId] = useState<number | null>(null);

  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin);

  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createPrice, setCreatePrice] = useState('');
  const [createCategory, setCreateCategory] = useState<Category>('代练');
  const [createDesc, setCreateDesc] = useState('');
  const [createError, setCreateError] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  const NAME_MAX = 30;
  const DESC_MAX = 100;

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productApi.adminAll();
      if (!res.success) {
        setError((res as unknown as { message?: string }).message || '加载失败');
        setProducts([]);
        return;
      }
      let list = res.products || [];
      if (status !== 'all') list = list.filter((p) => p.status === status);
      setProducts(list);
    } catch (e) {
      setError((e as Error).message || '无法连接后端');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.username.toLowerCase().includes(search.toLowerCase());
      const matchCategory = category === 'all' || p.category === category;
      return matchSearch && matchCategory;
    });
  }, [products, search, category]);

  const handleUnlist = async (id: number) => {
    if (!confirm('确定要下架该商品？')) return;
    setBusyId(id);
    try {
      const res = (await productApi.unlist(id)) as { success: boolean };
      if (res.success) setProducts((prev) => prev.filter((p) => p.id !== id));
      else alert('下架失败');
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRelist = async (id: number) => {
    setBusyId(id);
    try {
      const res = (await productApi.relist(id)) as { success: boolean };
      if (res.success)
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: 'active' } : p)),
        );
      else alert('重新上架失败');
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要彻底删除该商品？此操作不可恢复。')) return;
    setBusyId(id);
    try {
      const res = (await productApi.remove(id)) as { success: boolean };
      if (res.success) setProducts((prev) => prev.filter((p) => p.id !== id));
      else alert('删除失败');
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setCreateName('');
    setCreatePrice('');
    setCreateCategory('代练');
    setCreateDesc('');
    setCreateError('');
    setShowCreate(true);
  };

  const closeCreate = () => {
    if (createSubmitting) return;
    setShowCreate(false);
  };

  const submitCreate = async () => {
    setCreateError('');

    const name = createName.trim();
    const priceNum = Number(createPrice);
    const desc = createDesc.trim();

    if (!user || !user.username) {
      setCreateError('管理员登录态异常，请重新登录后再上架');
      return;
    }
    if (!name) {
      setCreateError('商品名称不能为空');
      return;
    }
    if (name.length > NAME_MAX) {
      setCreateError(`商品名称不能超过 ${NAME_MAX} 字`);
      return;
    }
    if (createPrice === '' || isNaN(priceNum) || priceNum < 0) {
      setCreateError('价格必须为非负数字');
      return;
    }
    if (desc.length > DESC_MAX) {
      setCreateError(`商品描述不能超过 ${DESC_MAX} 字`);
      return;
    }

    setCreateSubmitting(true);
    try {
      const userId =
        typeof user.id === 'number' && !Number.isNaN(user.id) && user.id > 0
          ? user.id
          : 0;
      const res = await productApi.create({
        name,
        price: priceNum,
        category: createCategory,
        description: desc,
        userId,
        username: user.username,
      });
      if (res.success) {
        setShowCreate(false);
        await load();
      } else {
        setCreateError(res.message || '上架失败');
      }
    } catch (e) {
      setCreateError((e as Error).message || '上架失败');
    } finally {
      setCreateSubmitting(false);
    }
  };

  const showCreateEntry = status === 'active' && isAdmin;

  return (
    <AdminDetailLayout
      title={title}
      subtitle={subtitle || `共 ${products.length} 件`}
      actions={
        <>
          {showCreateEntry && (
            <button
              onClick={openCreate}
              className="px-3 py-1.5 bg-emerald-500 text-white rounded text-sm hover:bg-emerald-600 inline-flex items-center gap-1"
            >
              <Upload size={14} />
              上架商品
            </button>
          )}
          <button
            onClick={load}
            className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
          >
            刷新
          </button>
        </>
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm mb-4">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text"
          placeholder="搜索商品名称或发布者..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="all">全部分类</option>
          <option value="代练">代练</option>
          <option value="陪玩">陪玩</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          加载中...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">商品名称</th>
                <th className="px-4 py-3 font-medium">分类</th>
                <th className="px-4 py-3 font-medium">价格</th>
                <th className="px-4 py-3 font-medium">发布者</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">发布时间</th>
                <th className="px-4 py-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge px-2 py-0.5 rounded text-xs ${
                        p.category === '代练'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}
                    >
                      {p.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-emerald-600 font-semibold">¥{p.price}</td>
                  <td className="px-4 py-3 text-gray-600">{p.username}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge px-2 py-0.5 rounded text-xs ${
                        p.status === 'active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {p.status === 'active' ? '上架中' : '已下架'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{p.created_at}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      {p.status === 'active' ? (
                        <button
                          onClick={() => handleUnlist(p.id)}
                          disabled={busyId === p.id}
                          className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition disabled:opacity-40"
                          title="下架"
                        >
                          <ArrowDownCircle size={18} />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleRelist(p.id)}
                          disabled={busyId === p.id}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition disabled:opacity-40"
                          title="重新上架"
                        >
                          <ArrowUpCircle size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(p.id)}
                        disabled={busyId === p.id}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-40"
                        title="删除"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-gray-400">
                    暂无符合条件的商品
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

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
                  className="flex-1 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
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
    </AdminDetailLayout>
  );
}