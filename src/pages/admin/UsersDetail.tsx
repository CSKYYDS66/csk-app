/**
 * 嵌入式后台 · 注册用户总数详情页
 * - 调用 /api/users 拉取所有用户
 * - 表格展示用户名 / 商品数 / 注册时间
 */
import { useEffect, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { userApi, type AdminUserRow } from '@/lib/api';
import { Trash2 } from 'lucide-react';

export default function UsersDetail() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.list();
      if (res.success) setUsers(res.users || []);
      else setError(res.message || '加载用户失败');
    } catch (e) {
      setError((e as Error).message || '无法连接后端');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该用户？该用户的商品仍会保留。')) return;
    setBusyId(id);
    try {
      const res = await userApi.remove(id);
      if (res.success) setUsers((prev) => prev.filter((u) => u.id !== id));
      else alert(res.message || '删除失败');
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(keyword.toLowerCase()),
  );

  return (
    <AdminDetailLayout
      title="注册用户总数"
      subtitle={`共 ${users.length} 位注册用户`}
      actions={
        <button
          onClick={load}
          className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
        >
          刷新
        </button>
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm mb-4">
          {error}
        </div>
      )}

      <div className="mb-4">
        <input
          type="text"
          placeholder="搜索用户名..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="w-full max-w-sm border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">用户ID</th>
              <th className="px-4 py-3 font-medium">账号</th>
              <th className="px-4 py-3 font-medium">商品数</th>
              <th className="px-4 py-3 font-medium">注册时间</th>
              <th className="px-4 py-3 font-medium text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  加载中...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  {keyword ? '未找到匹配用户' : '暂无注册用户'}
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">#{u.id}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{u.username}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs">
                      {u.product_count ?? 0} 件
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{u.created_at}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(u.id)}
                      disabled={busyId === u.id}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition disabled:opacity-40"
                      title="删除用户"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminDetailLayout>
  );
}
