/**
 * 商品卡片组件
 * - 显示商品信息
 * - 红色垃圾桶删除按钮（仅所有者可见）
 * - 下架/重新上架按钮（仅所有者可见，活动状态下显示下架按钮）
 */
import { type Product, orderApi } from '@/lib/api';
import { Trash2, Clock, User as UserIcon, EyeOff, Eye, ShoppingCart, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Props {
  product: Product;
  canDelete?: boolean;
  onDelete?: (id: number) => Promise<void> | void;
  onToggleList?: (id: number, currentStatus: 'active' | 'unlisted') => Promise<void> | void;
  showStatus?: boolean;
}

// 静态颜色映射，避免 Tailwind 扫描不到动态拼接的类名
const CATEGORY_STYLE = {
  代练: {
    text: 'text-neon-cyan',
    bg: 'bg-neon-cyan/10',
  },
  陪玩: {
    text: 'text-neon-purple',
    bg: 'bg-neon-purple/10',
  },
} as const;

export default function ProductCard({
  product,
  canDelete = false,
  onDelete,
  onToggleList,
  showStatus = false,
}: Props) {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  const handlePurchase = async () => {
    const userRaw = localStorage.getItem('currentUser')
    if (!userRaw) {
      alert('请先登录后再购买')
      return
    }
    try {
      const user = JSON.parse(userRaw)
      if (!user?.username) {
        alert('请先登录后再购买')
        return
      }
      setPurchasing(true)
      const createRes = await orderApi.create(product.id)
      if (!createRes.success || !createRes.order) {
        alert('创建订单失败')
        return
      }
      navigate(`/payment/${createRes.order.order_no}`)
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setPurchasing(false)
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (!confirm(`确定要删除商品「${product.name}」吗？`)) return;
    setDeleting(true);
    try {
      await onDelete(product.id);
    } finally {
      setDeleting(false);
    }
  };

  const handleToggle = async () => {
    if (!onToggleList) return;
    const current = (product.status as 'active' | 'unlisted') || 'active';
    const isActive = current === 'active';
    const msg = isActive ? `确定要下架商品「${product.name}」吗？` : `确定要重新上架「${product.name}」吗？`;
    if (!confirm(msg)) return;
    setToggling(true);
    try {
      await onToggleList(product.id, current);
    } finally {
      setToggling(false);
    }
  };

  // 容错：未知分类时使用「代练」配色，避免渲染异常
  const style = CATEGORY_STYLE[(product.category as '代练' | '陪玩')] ?? CATEGORY_STYLE['代练'];
  const isActive = product.status !== 'unlisted';

  return (
    <div className="glass rounded-lg p-4 relative group hover:border-neon-cyan/40 transition-all duration-300 hover:shadow-neon-cyan/20 hover:-translate-y-1">
      {/* 操作按钮组（右上角） */}
      {(canDelete || onToggleList) && (
        <div className="absolute top-3 right-3 flex gap-1.5 z-10">
          {onToggleList && (
            <button
              onClick={handleToggle}
              disabled={toggling}
              title={isActive ? '下架商品' : '重新上架'}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition shadow-neon-yellow ${
                isActive
                  ? 'bg-neon-yellow/15 hover:bg-neon-yellow text-neon-yellow hover:text-space-950 border-neon-yellow/40 hover:border-neon-yellow'
                  : 'bg-emerald-500/15 hover:bg-emerald-500 text-emerald-600 hover:text-white border-emerald-500/40 hover:border-emerald-500'
              }`}
            >
              {isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              title="删除商品"
              className="w-9 h-9 rounded-full bg-neon-red/15 hover:bg-neon-red text-neon-red hover:text-white border border-neon-red/40 hover:border-neon-red flex items-center justify-center transition shadow-neon-red hover:shadow-neon-red"
            >
              <Trash2 className={`w-4 h-4 ${deleting ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      )}

      {/* 状态标签（后台用） */}
      {showStatus && (
        <div className="absolute top-3 left-3">
          <span
            className={`px-2 py-0.5 text-[10px] font-mono rounded ${
              product.status === 'active'
                ? 'bg-neon-green/20 text-neon-green'
                : 'bg-zinc-500/20 text-zinc-400'
            }`}
          >
            {product.status === 'active' ? '上架中' : '已下架'}
          </span>
        </div>
      )}

      {/* 分类标签 */}
      <div
        className={`inline-block px-2.5 py-1 rounded text-xs font-medium ${style.bg} ${style.text} mb-3 ${showStatus ? 'mt-6' : ''}`}
      >
        {product.category}
      </div>

      {/* 商品名称 */}
      <h3 className="text-zinc-100 font-semibold text-base mb-2 pr-20 line-clamp-2 group-hover:text-neon-cyan transition">
        {product.name}
      </h3>

      {/* 描述 */}
      {product.description && (
        <p className="text-zinc-400 text-sm mb-3 line-clamp-2 min-h-[2.5rem]">{product.description}</p>
      )}

      {/* 价格 */}
      <div className="flex items-baseline gap-1 mb-3">
        <span className="text-neon-cyan font-display font-bold text-2xl">¥{product.price}</span>
        {!isActive && (
          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-zinc-700 text-zinc-300">
            已下架
          </span>
        )}
      </div>

      {/* 卖家信息 */}
      <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-neon-cyan/10">
        <div className="flex items-center gap-1.5">
          <UserIcon className="w-3 h-3" />
          <span className="truncate max-w-[100px]">{product.username}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3 h-3" />
          <span>{new Date(product.created_at).toLocaleDateString('zh-CN')}</span>
        </div>
      </div>

      {/* 购买按钮 */}
      {isActive && !canDelete && (
        <button
          onClick={handlePurchase}
          disabled={purchasing}
          className="w-full mt-3 py-2 rounded-lg neon-btn-cyan font-semibold text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-50"
        >
          {purchasing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              创建订单中...
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              立即购买
            </>
          )}
        </button>
      )}
    </div>
  );
}
