import { useState, useEffect } from 'react';
import {
  Users,
  Package,
  MessageSquare,
  Bell,
  ShoppingCart,
  Clock,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { useAuthStore } from '../store/auth';
import { adminApi, productApi, type Product, type AdminStats } from '../lib/api';

interface Stats {
  users: number;
  activeProducts: number;
  unlistedProducts: number;
  sessions: number;
  chatMessages: number;
  messages: number;
}

export default function Dashboard() {
  const setLogin = useAuthStore((s) => s.setLogin);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 刷新页面自动恢复登录态（兜底）
  useEffect(() => {
    setLogin(true);
  }, [setLogin]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [statsRes, productsRes] = await Promise.all([
          adminApi.getStats(),
          productApi.getAllProducts(),
        ]);
        if (cancelled) return;
        if (statsRes.success && (statsRes.data ?? (statsRes as unknown as { stats?: AdminStats }).stats)) {
          // 后端响应字段是 {success, stats}，这里做兼容读取
          const data = statsRes.data ?? (statsRes as unknown as { stats: AdminStats }).stats;
          setStats(data as Stats);
        } else {
          setError(statsRes.message || '获取统计数据失败');
        }
        if (productsRes.success && productsRes.data) {
          setRecentProducts(productsRes.data.slice(0, 5));
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message || '无法连接到后端服务');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">数据概览</h2>
        <p className="text-gray-500 text-sm mt-1">欢迎回来，查看平台运营数据</p>
      </div>

      {error && (
        <div className="card p-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>
      )}

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="注册用户" value={stats?.users ?? 0} icon={Users} color="blue" />
        <StatCard title="在售商品" value={stats?.activeProducts ?? 0} icon={Package} color="green" />
        <StatCard
          title="已下架商品"
          value={stats?.unlistedProducts ?? 0}
          icon={ShoppingCart}
          color="amber"
        />
        <StatCard title="客服会话" value={stats?.sessions ?? 0} icon={MessageSquare} color="purple" />
        <StatCard title="聊天消息" value={stats?.chatMessages ?? 0} icon={Clock} color="blue" />
        <StatCard title="系统通知" value={stats?.messages ?? 0} icon={Bell} color="red" />
      </div>

      {/* 最近上架商品 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">最近上架商品</h3>
            <span className="text-xs text-primary-600">共 {recentProducts.length} 件</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-400 text-sm">加载中...</div>
          ) : recentProducts.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">暂无商品数据</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                    <th className="pb-3 font-medium">商品名称</th>
                    <th className="pb-3 font-medium">分类</th>
                    <th className="pb-3 font-medium">价格</th>
                    <th className="pb-3 font-medium">发布者</th>
                    <th className="pb-3 font-medium">状态</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {recentProducts.map((product) => (
                    <tr key={product.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-3 font-medium text-gray-900">{product.name}</td>
                      <td className="py-3">
                        <span
                          className={`badge ${
                            product.category === '代练'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {product.category}
                        </span>
                      </td>
                      <td className="py-3 text-emerald-600 font-medium">¥{product.price}</td>
                      <td className="py-3 text-gray-600">{product.username}</td>
                      <td className="py-3">
                        <span
                          className={`badge ${
                            product.status === 'active' ? 'badge-success' : 'badge-secondary'
                          }`}
                        >
                          {product.status === 'active' ? '上架中' : '已下架'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 快捷操作 */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">快捷说明</h3>
          <div className="space-y-3 text-sm text-gray-700 leading-relaxed">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="font-medium text-gray-900">商品管理</p>
              <p className="text-xs text-gray-500 mt-1">上下架、删除商品</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="font-medium text-gray-900">客服回复</p>
              <p className="text-xs text-gray-500 mt-1">处理用户咨询</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="font-medium text-gray-900">发布通知</p>
              <p className="text-xs text-gray-500 mt-1">发送系统消息</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="font-medium text-gray-900">用户管理</p>
              <p className="text-xs text-gray-500 mt-1">查看注册用户</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
