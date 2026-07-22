import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { Package, Users, MessageSquare, Bell, LayoutDashboard } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface MenuItem {
  path: string;
  title: string;
  icon: typeof Package;
}

export default function Layout({ children }: Props) {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const menuList: MenuItem[] = [
    { path: '/dashboard', title: '数据概览', icon: LayoutDashboard },
    { path: '/products', title: '商品管理', icon: Package },
    { path: '/users', title: '用户管理', icon: Users },
    { path: '/chat', title: '客服会话', icon: MessageSquare },
    { path: '/messages', title: '系统通知', icon: Bell },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-60 bg-slate-900 text-white flex flex-col">
        <div className="h-16 flex items-center justify-center border-b border-slate-700 font-bold text-lg">
          归衡管理后台
        </div>
        <nav className="flex-1 py-4">
          {menuList.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 transition-colors text-sm ${
                  active
                    ? 'bg-slate-700 text-white border-l-4 border-primary-400'
                    : 'hover:bg-slate-800'
                }`}
              >
                <Icon size={18} />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-700 text-xs text-slate-400">
          © 2026 归衡游戏平台
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6">
          <span className="text-gray-700 font-medium">管理员后台</span>
          <button
            onClick={handleLogout}
            className="px-4 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition"
          >
            退出登录
          </button>
        </header>

        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
