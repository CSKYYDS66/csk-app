/**
 * 后台登录页 - 空白极简风格
 * - 仅账号 csk666 / 密码 qw258369
 * - 点击登录调用后端 /api/admin/login，校验通过后跳转到 /admin
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { adminApi } from '@/lib/api';
import { Shield, Loader2, AlertCircle } from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 已登录管理员直接进后台
  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username || !password) {
      setError('请输入账号和密码');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.login(username, password);
      if (res.success && res.token) {
        // 同步标记为管理员并跳转到嵌入式后台
        useAuthStore.setState({
          isLoggedIn: true,
          isAdmin: true,
          user: { id: 999999, username },
        });
        navigate('/admin', { replace: true });
      } else {
        setError(res.message || '管理员账号或密码错误');
      }
    } catch (err) {
      setError((err as Error).message || '登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-bg min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="admin-card p-8 shadow-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-canvas-900 mb-3">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-semibold text-canvas-900">归衡游戏 · 后台管理</h1>
            <p className="text-canvas-400 text-xs mt-1">管理员登录</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-canvas-600 mb-1.5">账号</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="管理员账号"
                className="w-full px-3 py-2.5 rounded-md admin-input text-sm"
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-xs text-canvas-600 mb-1.5">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="管理员密码"
                className="w-full px-3 py-2.5 rounded-md admin-input text-sm"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-red-50 border border-red-200 text-red-600 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full py-2.5 rounded-md bg-canvas-900 text-white text-sm font-medium hover:bg-canvas-800 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  登录中...
                </>
              ) : (
                '登录'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-canvas-400 text-xs mt-6">© 2026 归衡游戏</p>
      </div>
    </div>
  );
}
