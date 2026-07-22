/**
 * 用户管理（嵌入式后台）
 * - 显示所有注册用户（从 /api/users 获取）
 * - 包含商品发布数统计
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userApi, adminApi, type AdminUserRow } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

export default function UserListPage() {
  const navigate = useNavigate();
  const adminLogout = useAuthStore((s) => s.adminLogout);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [statsRes, usersRes] = await Promise.all([
          adminApi.stats().catch(() => null),
          userApi.list().catch(() => null),
        ]);
        if (cancelled) return;
        if (statsRes) setTotalUsers(statsRes.stats.users);
        if (usersRes?.success && usersRes.users) {
          setUsers(usersRes.users);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(keyword.toLowerCase()),
  );

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该用户吗？此操作不可恢复。')) return;
    try {
      await userApi.remove(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setTotalUsers((prev) => Math.max(0, prev - 1));
    } catch (e) {
      alert('删除失败：' + (e as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="flex justify-between items-center bg-white p-4 rounded shadow mb-6">
        <h1 className="text-xl font-bold">用户管理</h1>
        <div className="flex gap-3">
          <button onClick={() => navigate('/admin')} className="border px-3 py-2 rounded text-sm">
            返回后台首页
          </button>
          <button
            onClick={() => {
              adminLogout();
              navigate('/');
            }}
            className="bg-red-500 text-white px-3 py-2 rounded text-sm"
          >
            退出后台
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded shadow">
          <p className="text-gray-500 text-sm">平台注册用户总数</p>
          <p className="text-3xl font-bold text-blue-600">{totalUsers}</p>
        </div>
        <div className="bg-white p-5 rounded shadow">
          <p className="text-gray-500 text-sm">已上架商品用户数</p>
          <p className="text-3xl font-bold text-green-600">
            {users.filter((u) => (u.product_count ?? 0) > 0).length}
          </p>
        </div>
        <div className="bg-white p-5 rounded shadow">
          <p className="text-gray-500 text-sm">商品总数（活跃+下架）</p>
          <p className="text-3xl font-bold text-amber-600">
            {users.reduce((sum, u) => sum + (u.product_count ?? 0), 0)}
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow mb-4">
        <input
          type="text"
          placeholder="搜索用户名..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="w-full max-w-md border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-gray-600 text-left">
            <tr>
              <th className="p-3">用户ID</th>
              <th className="p-3">用户名</th>
              <th className="p-3">商品数</th>
              <th className="p-3">注册时间</th>
              <th className="p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-400">
                  加载中...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-400">
                  暂无用户数据
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3 text-gray-500">#{u.id}</td>
                  <td className="p-3 font-medium">{u.username}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs">
                      {u.product_count ?? 0} 件
                    </span>
                  </td>
                  <td className="p-3 text-gray-500 text-xs">{u.created_at}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="text-red-500 hover:text-red-700 text-xs transition"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
