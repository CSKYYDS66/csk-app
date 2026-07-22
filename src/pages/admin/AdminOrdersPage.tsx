/**
 * 嵌入式后台 · 订单管理页面
 *
 * 功能：
 * 1. 显示所有已下单订单列表
 * 2. 点击订单查看详情：下单账号名称 + 商品信息
 * 3. 每个订单可单独与买家聊天（独立于智能客服系统）
 * 4. 交易完成按钮：点击后订单移到出售记录
 * 5. 显示出售记录列表
 */
import { useEffect, useRef, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { orderApi, orderChatApi, paymentApi, type Order, type SaleRecord, type OrderChatMessage } from '@/lib/api';
import {
  ShoppingCart,
  CheckCircle2,
  Clock,
  MessageSquare,
  Send,
  X,
  FileText,
  Loader2,
  User as UserIcon,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [saleRecords, setSaleRecords] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [ordersRes, recordsRes] = await Promise.all([
        orderApi.adminOrders(),
        orderApi.saleRecords(),
      ]);
      setOrders(ordersRes.orders || []);
      setSaleRecords(recordsRes.records || []);
    } catch (e) {
      console.error('加载数据失败', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleComplete = async (orderNo: string) => {
    if (!confirm('确定完成此交易？订单将移到出售记录。')) return;
    try {
      await orderApi.completeOrder(orderNo);
      await loadData();
      setSelectedOrder(null);
    } catch (e) {
      alert('操作失败：' + (e as Error).message);
    }
  };

  const handleDelete = async (orderNo: string) => {
    if (!confirm('确定删除此订单？订单聊天记录也会一并删除，此操作不可恢复。')) return;
    try {
      await orderApi.deleteOrder(orderNo);
      await loadData();
      setSelectedOrder(null);
    } catch (e) {
      alert('删除失败：' + (e as Error).message);
    }
  };

  const handleConfirmPayment = async (orderNo: string) => {
    if (!confirm('确认买家已支付？订单状态将变为交易中。')) return;
    try {
      await paymentApi.confirmPayment(orderNo);
      await loadData();
    } catch (e) {
      alert('确认失败：' + (e as Error).message);
    }
  };

  const handleViewChat = (order: Order) => {
    setSelectedOrder(order);
    setChatOpen(true);
  };

  return (
    <AdminDetailLayout
      title="订单管理"
      subtitle="查看所有下单订单、联系买家、完成交易"
    >
      <div className="space-y-6">
        {/* 订单列表 */}
        <div className="bg-white rounded shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingCart size={18} className="text-blue-600" />
            <h2 className="text-lg font-semibold">已下单订单</h2>
            <span className="text-xs text-gray-400">共 {orders.length} 笔</span>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              加载中...
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <ShoppingCart size={40} className="mx-auto mb-2 opacity-40" />
              <p>暂无订单</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-gray-500 text-left border-b">
                <tr>
                  <th className="py-2">订单号</th>
                  <th className="py-2">商品名称</th>
                  <th className="py-2">购买者</th>
                  <th className="py-2">卖家</th>
                  <th className="py-2">金额</th>
                  <th className="py-2">状态</th>
                  <th className="py-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-3 font-mono text-xs text-gray-600">{o.order_no}</td>
                    <td className="py-3">{o.product_name}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-1">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
                          {o.buyer_username.charAt(0)}
                        </span>
                        <span>{o.buyer_username}</span>
                      </div>
                    </td>
                    <td className="py-3">{o.seller_username}</td>
                    <td className="py-3 text-emerald-600 font-medium">¥{o.price.toFixed(2)}</td>
                    <td className="py-3">
                      {o.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700">
                          <CheckCircle2 size={12} /> 交易中
                        </span>
                      ) : o.status === 'verifying' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-700">
                          <Clock size={12} /> 待确认
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700">
                          <Clock size={12} /> 待支付
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleViewChat(o)}
                          className="text-blue-600 hover:text-blue-800 transition p-1 rounded hover:bg-blue-50"
                          title="联系买家"
                        >
                          <MessageSquare size={16} />
                        </button>
                        {o.status === 'verifying' && o.payment_screenshot && (
                          <button
                            onClick={() => setPreviewImage(o.payment_screenshot)}
                            className="text-purple-600 hover:text-purple-800 transition p-1 rounded hover:bg-purple-50"
                            title="查看付款截图"
                          >
                            <ImageIcon size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(o.order_no)}
                          className="text-red-500 hover:text-red-700 transition p-1 rounded hover:bg-red-50"
                          title="删除订单"
                        >
                          <Trash2 size={16} />
                        </button>
                        {o.status === 'verifying' && (
                          <button
                            onClick={() => handleConfirmPayment(o.order_no)}
                            className="px-2 py-1 text-xs rounded transition bg-purple-600 text-white hover:bg-purple-700"
                          >
                            确认到账
                          </button>
                        )}
                        <button
                          onClick={() => handleComplete(o.order_no)}
                          disabled={o.status !== 'paid'}
                          className={`px-2 py-1 text-xs rounded transition ${
                            o.status === 'paid'
                              ? 'bg-green-600 text-white hover:bg-green-700'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          完成交易
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* 出售记录 */}
        <div className="bg-white rounded shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText size={18} className="text-purple-600" />
            <h2 className="text-lg font-semibold">出售记录</h2>
            <span className="text-xs text-gray-400">共 {saleRecords.length} 条</span>
          </div>

          {saleRecords.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <FileText size={40} className="mx-auto mb-2 opacity-40" />
              <p>暂无出售记录</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-gray-500 text-left border-b">
                <tr>
                  <th className="py-2">订单号</th>
                  <th className="py-2">商品名称</th>
                  <th className="py-2">购买者</th>
                  <th className="py-2">卖家</th>
                  <th className="py-2">金额</th>
                  <th className="py-2">下单时间</th>
                  <th className="py-2">完成时间</th>
                </tr>
              </thead>
              <tbody>
                {saleRecords.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 text-gray-600">
                    <td className="py-3 font-mono text-xs">{r.order_no}</td>
                    <td className="py-3">{r.product_name}</td>
                    <td className="py-3">{r.buyer_username}</td>
                    <td className="py-3">{r.seller_username}</td>
                    <td className="py-3 text-emerald-600">¥{r.price.toFixed(2)}</td>
                    <td className="py-3 text-xs">{r.created_at}</td>
                    <td className="py-3 text-xs">{r.completed_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 订单详情 + 订单聊天弹窗 */}
      {chatOpen && selectedOrder && (
        <OrderChatDialog order={selectedOrder} onClose={() => { setChatOpen(false); setSelectedOrder(null); }} />
      )}

      {/* 付款截图预览 */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4"
          onClick={() => setPreviewImage(null)}
        >
          <img src={previewImage} alt="付款截图" className="max-w-full max-h-full object-contain rounded" />
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/20 rounded-full">
            <X size={24} />
          </button>
        </div>
      )}
    </AdminDetailLayout>
  );
}

/* 订单聊天弹窗（管理员侧） */
function OrderChatDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // 初始化订单聊天会话
  useEffect(() => {
    const init = async () => {
      try {
        const res = await orderChatApi.openSession({
          orderNo: order.order_no,
          buyerId: order.buyer_id,
          buyerUsername: order.buyer_username,
          productName: order.product_name,
        });
        if (res.success && res.session?.id) {
          setSessionId(res.session.id);
        }
      } catch (e) {
        console.error('[订单聊天] 初始化失败', e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [order.order_no]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
        {/* 头部 */}
        <div className="px-4 py-3 border-b flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-medium">
              {order.buyer_username.charAt(0)}
            </div>
            <div>
              <h3 className="font-semibold">{order.buyer_username}</h3>
              <p className="text-xs text-gray-500">订单号：{order.order_no}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded">
            <X size={18} />
          </button>
        </div>

        {/* 订单详情 */}
        <div className="px-4 py-3 border-b bg-blue-50/50">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">商品名称：</span>
              <span className="font-medium">{order.product_name}</span>
            </div>
            <div>
              <span className="text-gray-500">金额：</span>
              <span className="text-emerald-600 font-bold">¥{order.price.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-gray-500">卖家：</span>
              <span>{order.seller_username}</span>
            </div>
            <div>
              <span className="text-gray-500">下单时间：</span>
              <span>{order.created_at}</span>
            </div>
          </div>
        </div>

        {/* 聊天区域 */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              连接中...
            </div>
          ) : sessionId ? (
            <AdminOrderChatBox sessionId={sessionId} buyerUsername={order.buyer_username} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              无法建立聊天连接
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* 管理员侧订单聊天消息区 */
function AdminOrderChatBox({ sessionId, buyerUsername }: { sessionId: number; buyerUsername: string }) {
  const [messages, setMessages] = useState<OrderChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const POLL_INTERVAL = 2000;

  const load = async () => {
    try {
      const res = await orderChatApi.getMessages(sessionId);
      if (!res.success) return;
      const next = res.messages || [];
      setMessages((prev) => {
        if (prev.length !== next.length || prev.some((m, i) => m.id !== next[i]?.id)) {
          return next;
        }
        return prev;
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_INTERVAL);
    return () => window.clearInterval(timer);
  }, [sessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      });
    }
  }, [messages]);

  const handleSend = async () => {
    const text = reply.trim();
    if (!text) return;
    setSending(true);
    try {
      const res = await orderChatApi.sendMessage(sessionId, text, 'admin');
      if (res.success && res.message) {
        setMessages((prev) => [...prev, res.message]);
      }
      setReply('');
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('图片不能超过 3MB');
      e.target.value = '';
      return;
    }

    setSending(true);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await orderChatApi.sendMessage(sessionId, '', 'admin', dataUrl);
      if (res.success && res.message) {
        setMessages((prev) => [...prev, res.message]);
      }
    } catch (e) {
      alert('图片发送失败');
    } finally {
      setSending(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2 bg-gray-50">
        {messages.map((m) => {
          const isAdmin = m.sender === 'admin';
          return (
            <div key={m.id} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} group`}>
              <div
                className={`max-w-[80%] px-3 py-2 rounded-lg text-sm relative ${
                  isAdmin
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-900'
                }`}
              >
                <div className={`text-[10px] mb-0.5 ${isAdmin ? 'text-blue-100' : 'text-gray-500'}`}>
                  {isAdmin ? '管理员' : buyerUsername} · {m.created_at}
                </div>
                {m.content && <div className="whitespace-pre-wrap break-words">{m.content}</div>}
                {m.image_url && (
                  <img
                    src={m.image_url}
                    alt="图片"
                    className="mt-1 max-w-full max-h-48 rounded cursor-pointer object-cover"
                    onClick={() => setPreviewImage(m.image_url)}
                  />
                )}
                <button
                  onClick={() => {
                    if (!confirm('确定删除这条消息？')) return;
                    orderChatApi.deleteMessage(m.id).then(() => load()).catch(() => alert('删除失败'));
                  }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-gray-700 hover:bg-red-600 text-white"
                  title="删除消息"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-xs flex flex-col items-center gap-1">
            <UserIcon size={20} className="opacity-40" />
            等待买家发言...
          </div>
        )}
      </div>

      <div className="p-3 border-t flex gap-2 items-center">
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={sending}
          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition disabled:opacity-40 flex-shrink-0"
          title="发送图片"
        >
          <ImageIcon size={16} />
        </button>
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
          placeholder="回复买家..."
          className="flex-1 border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={sending}
        />
        <button
          onClick={handleSend}
          disabled={!reply.trim() || sending}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition disabled:opacity-40 flex items-center gap-1 text-sm"
        >
          <Send size={14} />
          {sending ? '...' : '发送'}
        </button>
      </div>

      {/* 图片预览 */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4"
          onClick={() => setPreviewImage(null)}
        >
          <img src={previewImage} alt="预览" className="max-w-full max-h-full object-contain rounded" />
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/20 rounded-full">
            <X size={24} />
          </button>
        </div>
      )}
    </>
  );
}
