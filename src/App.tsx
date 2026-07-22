import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
// 前台页面
import Login from '@/pages/Login';
import Home from '@/pages/Home';
import MyProfile from '@/pages/MyProfile';
import Payment from '@/pages/Payment';
// 后台页面（用户端嵌入式后台，仅二级管理员校验通过后可访问）
import AdminLogin from '@/pages/admin/AdminLogin';
import AdminHome from '@/pages/admin/AdminHome';
import UserListPage from '@/pages/admin/UserListPage';
import UsersDetail from '@/pages/admin/UsersDetail';
import AdminProductList from '@/pages/admin/AdminProductList';
import ChatSessionsDetail from '@/pages/admin/ChatSessionsDetail';
import ChatMessagesDetail from '@/pages/admin/ChatMessagesDetail';
import SystemMessagesDetail from '@/pages/admin/SystemMessagesDetail';
import AdminOrdersPage from '@/pages/admin/AdminOrdersPage';
import PaymentSettingsPage from '@/pages/admin/PaymentSettingsPage';
import Admin2Login from '@/pages/admin/Admin2Login';
import Admin2Login2 from '@/pages/admin/Admin2Login2';
import Admin2Home from '@/pages/admin/Admin2Home';
// 状态管理
import { useAuthStore } from '@/store/auth';

/**
 * 嵌入式后台路由守卫：
 * - 已登录管理员（isAdmin=true）直接放行
 * - 未登录则跳转后台登录页 /admin/login
 */
function AdminGuard({ children }: { children: React.ReactNode }) {
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const navigate = useNavigate();
  useEffect(() => {
    if (!isAdmin) navigate('/admin/login', { replace: true });
  }, [isAdmin, navigate]);
  if (!isAdmin) return null;
  return <>{children}</>;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* 前台路由 */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Home />} />
        <Route path="/profile" element={<MyProfile />} />
        <Route path="/payment/:orderNo" element={<Payment />} />

        {/* 后台路由（嵌入式，仅保留二级管理员校验通过后的简易控制台） */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminGuard>
              <AdminHome />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/user-list"
          element={
            <AdminGuard>
              <UserListPage />
            </AdminGuard>
          }
        />

        {/* 数据卡片详情页（AdminHome 可点击跳转） */}
        <Route
          path="/admin/users"
          element={
            <AdminGuard>
              <UsersDetail />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/products/active"
          element={
            <AdminGuard>
              <AdminProductList status="active" title="在售商品" />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/products/unlisted"
          element={
            <AdminGuard>
              <AdminProductList status="unlisted" title="已下架商品" />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/chat-sessions"
          element={
            <AdminGuard>
              <ChatSessionsDetail />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/chat-messages"
          element={
            <AdminGuard>
              <ChatMessagesDetail />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/system-messages"
          element={
            <AdminGuard>
              <SystemMessagesDetail />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <AdminGuard>
              <AdminOrdersPage />
            </AdminGuard>
          }
        />
        <Route
          path="/admin/payment-settings"
          element={
            <AdminGuard>
              <PaymentSettingsPage />
            </AdminGuard>
          }
        />

        {/* 后台2路由（独立两层认证，收款码管理） */}
        <Route path="/admin2/login" element={<Admin2Login />} />
        <Route path="/admin2/login2" element={<Admin2Login2 />} />
        <Route path="/admin2" element={<Admin2Home />} />

        {/* 兜底：未匹配路由回到首页 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
