import { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, Send, Clock, X } from 'lucide-react';
import { adminApi, type SystemMessage } from '../lib/api';

export default function Messages() {
  const [messages, setMessages] = useState<SystemMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const loadMessages = async () => {
      setLoading(true);
      try {
        const res = await adminApi.getMessages();
        if (cancelled) return;
        if (res.success && Array.isArray(res.data)) {
          setMessages(res.data);
        } else {
          setError(res.message || '加载消息失败');
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message || '无法连接到后端');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadMessages();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSend = async () => {
    if (!newContent.trim()) return;

    setSending(true);
    try {
      const res = await adminApi.sendMessage(newContent.trim());
      if (res.success && res.data) {
        const newMsg = res.data;
        if (newMsg && typeof newMsg === 'object' && 'id' in newMsg) {
          setMessages((prev) => [newMsg, ...prev]);
        }
        setNewContent('');
        setShowModal(false);
      } else {
        setError(res.message || '发布失败');
      }
    } catch (err) {
      setError((err as Error).message || '发布失败');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条消息吗？')) return;

    try {
      const res = (await adminApi.deleteMessage(id)) as { success: boolean };
      if (res.success) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } catch (err) {
      setError((err as Error).message || '删除失败');
    }
  };

  const getSenderLabel = (sender: string) => {
    switch (sender) {
      case 'system':
        return { label: '系统', color: 'bg-blue-100 text-blue-700' };
      case 'admin':
        return { label: '管理员', color: 'bg-emerald-100 text-emerald-700' };
      default:
        return { label: sender, color: 'bg-gray-100 text-gray-700' };
    }
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">系统消息</h2>
          <p className="text-gray-500 text-sm mt-1">管理平台系统通知和公告</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm flex items-center gap-2"
        >
          <Plus size={16} />
          发布消息
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          {error}
        </div>
      )}

      {/* 统计卡片区域 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Bell className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{messages.length}</p>
              <p className="text-sm text-gray-500">消息总数</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
              <Send className="text-emerald-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {messages.filter((m) => m.sender === 'admin').length}
              </p>
              <p className="text-sm text-gray-500">管理员发布</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <Clock className="text-purple-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {messages.length > 0 ? '最新' : '-'}
              </p>
              <p className="text-sm text-gray-500">
                {messages.length > 0 ? messages[0].created_at : '暂无消息'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 消息列表卡片 */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-500 text-sm">
            加载中...
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {messages.map((msg) => {
              const senderInfo = getSenderLabel(msg.sender);
              return (
                <div key={msg.id} className="p-5 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          msg.sender === 'system' ? 'bg-blue-100' : 'bg-emerald-100'
                        }`}
                      >
                        <Bell
                          size={20}
                          className={msg.sender === 'system' ? 'text-blue-600' : 'text-emerald-600'}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <span
                            className={`badge ${senderInfo.color} px-2.5 py-0.5 rounded-full text-xs font-medium`}
                          >
                            {senderInfo.label}
                          </span>
                          <span className="text-xs text-gray-400">{msg.created_at}</span>
                        </div>
                        <p className="text-gray-900 leading-relaxed">{msg.content}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(msg.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-4 flex-shrink-0"
                      title="删除"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
            {messages.length === 0 && !loading && (
              <div className="py-16 text-center text-gray-400">
                <Bell size={40} className="mx-auto mb-3 opacity-50" />
                <p>暂无系统消息</p>
                <p className="text-xs mt-1">点击右上角发布第一条消息</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 发布消息弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">发布系统消息</h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">消息内容</label>
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="请输入消息内容..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm resize-none"
                rows={4}
                maxLength={200}
              />
              <p className="text-xs text-gray-400 mt-2 text-right">
                {newContent.length}/200
              </p>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              >
                取消
              </button>
              <button
                onClick={handleSend}
                disabled={!newContent.trim() || sending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send size={16} />
                {sending ? '发布中...' : '发布'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
