/**
 * 嵌入式后台 · 系统通知详情页
 * - 列出全部 messages 表记录
 * - 支持发布新通知 / 删除
 */
import { useEffect, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { adminApi, type Message } from '@/lib/api';
import { Bell, Trash2, Plus, Send, X, Loader2 } from 'lucide-react';

const getSenderLabel = (sender: string) => {
  switch (sender) {
    case 'system':
      return { label: '系统', color: 'bg-blue-100 text-blue-700' }
    case 'admin':
      return { label: '管理员', color: 'bg-emerald-100 text-emerald-700' }
    default:
      return { label: sender, color: 'bg-gray-100 text-gray-700' }
  }
}

export default function SystemMessagesDetail() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [newContent, setNewContent] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.messages()
      if (res.success) setMessages(res.messages || [])
      else setError((res as unknown as { message?: string }).message || '加载失败')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSend = async () => {
    const text = newContent.trim()
    if (!text) return
    setSending(true)
    try {
      const res = await adminApi.addMessage(text)
      if (res.success && res.message) {
        setMessages((prev) => [res.message as Message, ...prev])
        setNewContent('')
        setShowModal(false)
      } else {
        alert('发布失败')
      }
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条消息？')) return
    try {
      const res = (await adminApi.removeMessage(id)) as { success: boolean }
      if (res.success) setMessages((prev) => prev.filter((m) => m.id !== id))
      else alert('删除失败')
    } catch (e) {
      alert((e as Error).message)
    }
  }

  return (
    <AdminDetailLayout
      title="系统通知"
      subtitle={`共 ${messages.length} 条消息`}
      actions={
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 flex items-center gap-1"
        >
          <Plus size={14} />
          发布通知
        </button>
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> 加载中...
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">
          <Bell size={36} className="mx-auto mb-2 opacity-40" />
          暂无系统通知，点击右上角发布第一条。
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {messages.map((msg) => {
            const info = getSenderLabel(msg.sender)
            return (
              <div key={msg.id} className="flex items-start gap-4 py-4 hover:bg-gray-50 -mx-2 px-2 rounded">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    msg.sender === 'system' ? 'bg-blue-100' : 'bg-emerald-100'
                  }`}
                >
                  <Bell
                    size={18}
                    className={msg.sender === 'system' ? 'text-blue-600' : 'text-emerald-600'}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`badge px-2 py-0.5 rounded text-xs ${info.color}`}>
                      {info.label}
                    </span>
                    <span className="text-xs text-gray-400">{msg.created_at}</span>
                  </div>
                  <p className="text-gray-900">{msg.content}</p>
                </div>
                <button
                  onClick={() => handleDelete(msg.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition flex-shrink-0"
                  title="删除"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* 发布弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">发布系统通知</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="请输入通知内容..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={4}
              maxLength={500}
            />
            <div className="text-xs text-gray-400 mt-1 text-right">
              {newContent.length}/500
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleSend}
                disabled={!newContent.trim() || sending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 flex items-center gap-1 disabled:opacity-40"
              >
                <Send size={14} />
                {sending ? '发布中...' : '发布'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminDetailLayout>
  );
}
