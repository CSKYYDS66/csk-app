import { useState, useEffect } from 'react';
import { Search, Users as UsersIcon, Calendar } from 'lucide-react';
import { productApi } from '../lib/api';

interface AggregatedUser {
  id: number;
  username: string;
  productCount: number;
  firstSeen: string;
  lastSeen: string;
}

export default function Users() {
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userList, setUserList] = useState<AggregatedUser[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await productApi.getAllProducts();
        if (cancelled) return;
        if (!res.success) {
          setError(res.message || '加载用户数据失败');
          return;
        }
        const map = new Map<number, AggregatedUser>();
        for (const p of res.data || []) {
          const cur = map.get(p.user_id);
          if (cur) {
            cur.productCount += 1;
            if (p.created_at > cur.lastSeen) cur.lastSeen = p.created_at;
            if (p.created_at < cur.firstSeen) cur.firstSeen = p.created_at;
          } else {
            map.set(p.user_id, {
              id: p.user_id,
              username: p.username,
              productCount: 1,
              firstSeen: p.created_at,
              lastSeen: p.created_at,
            });
          }
        }
        setUserList(
          Array.from(map.values()).sort((a, b) => b.productCount - a.productCount),
        );
      } catch (err) {
        if (!cancelled) setError((err as Error).message || '无法连接到后端');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredUsers = userList.filter((u) =>
    u.username.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const avgProduct = userList.length
    ? (userList.reduce((s, u) => s + u.productCount, 0) / userList.length).toFixed(1)
    : '0';

  const formatDate = (dateStr: string): string => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return Number.isNaN(date.getTime()) ? dateStr : date.toLocaleDateString();
  };

  return (
    <div className="space-y-4 p-4">
      {/* 人均发布商品统计卡片 */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
            <Calendar className="text-purple-600" size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{avgProduct}</p>
            <p className="text-sm text-gray-500">人均发布商品数</p>
          </div>
        </div>
      </div>

      {/* 搜索栏 */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜索用户名..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* 用户列表表格 */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-500">加载中，请稍候...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-6 py-3 font-medium">用户ID</th>
                  <th className="px-6 py-3 font-medium">用户名</th>
                  <th className="px-6 py-3 font-medium">发布商品数</th>
                  <th className="px-6 py-3 font-medium">首次发布时间</th>
                  <th className="px-6 py-3 font-medium">最近发布</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-500">#{user.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                          {user.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <span className="font-medium text-gray-900">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs">
                        {user.productCount} 件
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">{formatDate(user.firstSeen)}</td>
                    <td className="px-6 py-4 text-gray-500 text-xs">{formatDate(user.lastSeen)}</td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && !loading && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center text-gray-400">
                      <UsersIcon size={40} className="mx-auto mb-3 opacity-50" />
                      <p className="font-medium">暂无用户数据</p>
                      <p className="text-xs mt-1">有用户发布商品后会在此显示</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 底部说明提示 */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <p className="text-sm text-amber-800">
          <span className="font-medium">说明：</span>
          由于后端暂无独立的用户列表 API，当前页面从商品数据聚合生成活跃发布用户。如需完整用户增删改查，可后续在后端扩展用户管理接口。
        </p>
      </div>
    </div>
  );
}
