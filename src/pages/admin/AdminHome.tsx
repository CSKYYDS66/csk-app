/**
 * 嵌入式后台首页（用户端内部，AdminGuard 受保护）
 * - 数据总览：调用后端 /api/admin/stats
 * - 最近商品：调用后端 /api/products/admin/all
 * - 6 个统计卡片均可点击，跳转到各自的详情页
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownCircle, ArrowUpCircle, Trash2, ShoppingCart } from 'lucide-react';
import { adminApi, productApi, type Product } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

interface Stats {
  users: number;
  activeProducts: number;
  unlistedProducts: number;
  orders: number;
  sessions: number;
  chatMessages: number;
  messages: number;
}

interface ClickableCard {
  label: string;
  value: number | string;
  color: string;
  to: string;
  isChat?: boolean;
}

export default function AdminHome() {
  const navigate = useNavigate();
  const adminLogout = useAuthStore((s) => s.adminLogout);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [statsRes, productsRes] = await Promise.all([
          adminApi.stats().catch(() => null),
          productApi.adminAll().catch(() => null),
        ]);
        if (cancelled) return;
        if (statsRes) setStats(statsRes.stats);
        if (productsRes) setRecentProducts((productsRes.products || []).slice(0, 5));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = () => {
    adminLogout();
    navigate('/');
  };

  const handleUnlist = async (id: number) => {
    if (busyId !== null) return;
    setBusyId(id);
    try {
      await productApi.unlist(id);
      setRecentProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: 'unlisted' } : p)),
      );
    } catch (err) {
      console.error('下架失败:', err);
      alert((err as Error).message || '下架失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleRelist = async (id: number) => {
    if (busyId !== null) return;
    setBusyId(id);
    try {
      await productApi.relist(id);
      setRecentProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: 'active' } : p)),
      );
    } catch (err) {
      console.error('重新上架失败:', err);
      alert((err as Error).message || '重新上架失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (busyId !== null) return;
    if (!confirm('确定要彻底删除该商品？此操作不可恢复。')) return;
    setBusyId(id);
    try {
      await productApi.remove(id);
      setRecentProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error('删除失败:', err);
      alert((err as Error).message || '删除失败');
    } finally {
      setBusyId(null);
    }
  };

  const cards: ClickableCard[] = [
    {
      label: '注册用户总数',
      value: stats?.users ?? 0,
      color: 'text-blue-600',
      to: '/admin/users',
    },
    {
      label: '在售商品',
      value: stats?.activeProducts ?? 0,
      color: 'text-green-600',
      to: '/admin/products/active',
    },
    {
      label: '已下架商品',
      value: stats?.unlistedProducts ?? 0,
      color: 'text-amber-600',
      to: '/admin/products/unlisted',
    },
    {
      label: '已下单订单',
      value: stats?.orders ?? 0,
      color: 'text-cyan-600',
      to: '/admin/orders',
    },
    {
      label: '客服会话',
      value: stats?.sessions ?? 0,
      color: 'text-purple-600',
      to: '/admin/chat-sessions',
      isChat: true,
    },
    {
      label: '聊天消息',
      value: stats?.chatMessages ?? 0,
      color: 'text-blue-500',
      to: '/admin/chat-messages',
      isChat: true,
    },
    {
      label: '系统通知',
      value: stats?.messages ?? 0,
      color: 'text-red-500',
      to: '/admin/system-messages',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      {/* 顶部导航 */}
      <div className="flex justify-between items-center bg-white p-4 rounded shadow mb-6">
        <h1 className="text-xl font-bold">商城管理后台 · 数据总览</h1>
        <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded text-sm">
          退出后台
        </button>
      </div>

      {/* 侧边菜单 + 主内容 */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="w-full md:w-56 bg-white rounded shadow p-4 flex-shrink-0">
          <div className="flex flex-col gap-3 text-sm">
            <button onClick={() => navigate('/admin')} className="bg-blue-500 text-white p-2 rounded text-left">
              数据总览
            </button>
            <button onClick={() => navigate('/admin/orders')} className="border p-2 rounded text-left hover:bg-gray-50">
              订单管理
            </button>
            <button onClick={() => navigate('/')} className="border p-2 rounded text-left hover:bg-gray-50">
              返回前台
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-6 leading-relaxed">
            说明：嵌入式后台为用户端内置的精简版控制台，详细管理功能请前往独立后台 admin-panel。
            <br />
            点击上方任意统计卡片即可查看详细数据。
          </p>
        </div>

        <div className="flex-1 space-y-6">
          {/* 统计卡片网格 - 6个可点击按钮 */}
          <div className="bg-white rounded shadow p-6">
            <h2 className="text-lg font-semibold mb-4">数据总览</h2>
            {loading ? (
              <div className="text-gray-400 py-8 text-center">加载中...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map((c) => (
                  <button
                    key={c.label}
                    onClick={() => navigate(c.to)}
                    className="bg-gray-50 hover:bg-white hover:shadow-lg hover:shadow-blue-100 p-6 rounded text-center transition-all duration-300 cursor-pointer border border-gray-200 hover:border-blue-500 hover:-translate-y-0.5 group"
                  >
                    <div
                      className={`text-3xl font-bold ${c.color} transition-all duration-300 group-hover:scale-110 group-hover:brightness-90`}
                    >
                      {c.value}
                      {c.isChat && (
                        <span className="ml-2 text-xs text-gray-400 font-normal">聊天框</span>
                      )}
                    </div>
                    <div className="text-gray-700 mt-1 font-medium">{c.label}</div>
                    <div className="text-xs text-blue-500 mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                      点击查看详情 →
                    </div>
                  </button>
                ))}
              </div>
            )}
            {!stats && !loading && (
              <div className="text-gray-400 py-2 text-center text-xs">无法连接后端，请确认服务已启动</div>
            )}
          </div>

          {/* 最近商品 */}
          <div className="bg-white rounded shadow p-6">
            <h2 className="text-lg font-semibold mb-4">最近商品</h2>
            {recentProducts.length === 0 ? (
              <div className="text-gray-400 py-4 text-center text-sm">暂无商品数据</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-gray-500 text-left border-b">
                  <tr>
                    <th className="py-2">商品名称</th>
                    <th className="py-2">分类</th>
                    <th className="py-2">价格</th>
                    <th className="py-2">发布者</th>
                    <th className="py-2">状态</th>
                    <th className="py-2">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProducts.map((p) => {
                    const isBusy = busyId === p.id;
                    const disabledCls = isBusy
                      ? 'opacity-50 cursor-not-allowed'
                      : '';
                    return (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="py-2">{p.name}</td>
                        <td className="py-2">{p.category}</td>
                        <td className="py-2 text-emerald-600">¥{p.price}</td>
                        <td className="py-2 text-gray-600">{p.username}</td>
                        <td className="py-2">
                          {p.status === 'active' ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                              在售中
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                              已下架
                            </span>
                          )}
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-3">
                            {p.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => handleUnlist(p.id)}
                                disabled={isBusy}
                                title="下架"
                                className={`inline-flex items-center gap-1 text-amber-600 hover:text-amber-800 transition ${disabledCls}`}
                              >
                                <ArrowDownCircle size={16} />
                                <span>下架</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleRelist(p.id)}
                                disabled={isBusy}
                                title="重新上架"
                                className={`inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-800 transition ${disabledCls}`}
                              >
                                <ArrowUpCircle size={16} />
                                <span>重新上架</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id)}
                              disabled={isBusy}
                              title="删除"
                              className={`inline-flex items-center gap-1 text-red-600 hover:text-red-800 transition ${disabledCls}`}
                            >
                              <Trash2 size={16} />
                              <span>删除</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
