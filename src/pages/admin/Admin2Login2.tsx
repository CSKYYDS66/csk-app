/**
 * 后台2 第二层登录页
 * - 账号 csk258147 / 密码 ab159357
 * - 必须先通过第一层验证才能访问
 * - 验证通过后跳转到后台2首页 /admin2
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { admin2Api } from '@/lib/api';
import { Shield, Loader2, AlertCircle, Lock, User, ArrowLeft } from 'lucide-react';

const ADMIN2_TOKEN_KEY = 'admin2Token';
const ADMIN2_LAYER1_PASS = 'admin2Layer1Pass';

export default function Admin2Login2() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem(ADMIN2_TOKEN_KEY);
    if (token) {
      navigate('/admin2', { replace: true });
      return;
    }
    const layer1Pass = localStorage.getItem(ADMIN2_LAYER1_PASS);
    if (!layer1Pass) {
      navigate('/admin2/login', { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username || !password) {
      setError('账号和密码不能为空');
      return;
    }
    setLoading(true);
    try {
      const res = await admin2Api.verify(username, password);
      if (res.success && res.token) {
        localStorage.removeItem(ADMIN2_LAYER1_PASS);
        localStorage.setItem(ADMIN2_TOKEN_KEY, res.token);
        navigate('/admin2', { replace: true });
      } else {
        setError(res.message || '账号或密码错误');
      }
    } catch (err) {
      setError((err as Error).message || '验证失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    localStorage.removeItem(ADMIN2_LAYER1_PASS);
    navigate('/admin2/login', { replace: true });
  };

  return (
    <div className="admin-bg min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="admin-card p-8 shadow-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-canvas-900 mb-3">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-semibold text-canvas-900">归衡游戏 · 后台2管理</h1>
            <p className="text-canvas-400 text-xs mt-1">第二层验证</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-canvas-600 mb-1.5">账号</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="管理员账号"
                  className="w-full pl-10 pr-3 py-2.5 rounded-md admin-input text-sm"
                  autoComplete="username"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-canvas-600 mb-1.5">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="管理员密码"
                  className="w-full pl-10 pr-3 py-2.5 rounded-md admin-input text-sm"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-red-50 border border-red-200 text-red-600 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleBack}
                className="px-4 py-2.5 rounded-md border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                返回
              </button>
              <button
                type="submit"
                disabled={loading || !username || !password}
                className="flex-1 py-2.5 rounded-md bg-canvas-900 text-white text-sm font-medium hover:bg-canvas-800 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    登录中...
                  </>
                ) : (
                  '确认登录'
                )}
              </button>
            </div>
          </form>
        </div>

        <p className="text-center text-canvas-400 text-xs mt-6">© 2026 归衡游戏 · 后台2</p>
      </div>
    </div>
  );
}
