/**
 * 嵌入式后台详情页公共布局
 * - 左上角返回按钮，回到 /admin
 * - 标题 + 主内容区
 */
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export default function AdminDetailLayout({ title, subtitle, actions, children }: Props) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="flex justify-between items-center bg-white p-4 rounded shadow mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admin')}
            className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            返回总览
          </button>
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      <div className="bg-white rounded shadow p-6">{children}</div>
    </div>
  );
}
