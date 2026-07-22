import { useState, useEffect, useRef } from 'react'
import { MessageSquare, Send, Trash2, Lock, Unlock, RefreshCw } from 'lucide-react'
import { adminApi, type ChatSession, type ChatMessage } from '../lib/api'

export default function Chat() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [replyContent, setReplyContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadSessions()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadSessions = async () => {
    setLoading(true)
    try {
      const res = await adminApi.getChatSessions()
      if (res.success && res.data) {
        setSessions(res.data)
      }
    } catch (err) {
      console.error('加载会话失败', err)
    } finally {
      setLoading(false)
    }
  }


  const loadSessionMessages = async (session: ChatSession) => {
    setSelectedSession(session)
    try {
      const res = await adminApi.getSessionMessages(session.id)
      if (res.success && res.data) {
        setMessages(res.data.messages || [])
      }
    } catch (err) {
      console.error('加载消息失败', err)
    }
  }

  const handleSendReply = async () => {
    if (!replyContent.trim() || !selectedSession) return

    setSending(true)
    try {
      const res = await adminApi.replySession(selectedSession.id, replyContent.trim())
      if (res.success && res.data) {
        const newMsg = res.data
        if (newMsg && typeof newMsg === 'object' && 'id' in newMsg) {
          setMessages((prev) => [...prev, newMsg])
        }
        setReplyContent('')
        setSessions((prev) =>
          prev.map((s) =>
            s.id === selectedSession.id
              ? {
                  ...s,
                  last_message: replyContent.trim().slice(0, 80),
                  last_message_at: new Date().toISOString(),
                }
              : s,
          ),
        )
      }
    } catch {
      alert('发送失败')
    } finally {
      setSending(false)
    }
  }

  const handleToggleStatus = async (session: ChatSession) => {
    const newStatus = session.status === 'open' ? 'closed' : 'open'
    const action = newStatus === 'closed' ? '关闭' : '开启'
    if (!confirm(`确定要${action}该会话吗？`)) return

    try {
      const res = await adminApi.updateSessionStatus(session.id, newStatus)
      if (res.success) {
        setSessions(prev => prev.map(s =>
          s.id === session.id ? { ...s, status: newStatus } : s
        ))
        if (selectedSession?.id === session.id) {
          setSelectedSession({ ...selectedSession, status: newStatus })
        }
      }
    } catch {
      alert('操作失败')
    }
  }

  const handleDeleteSession = async (session: ChatSession) => {
    if (!confirm('确定要删除该会话及所有消息吗？此操作不可恢复。')) return

    try {
      const res = await adminApi.deleteSession(session.id)
      if (res.success) {
        setSessions(prev => prev.filter(s => s.id !== session.id))
        if (selectedSession?.id === session.id) {
          setSelectedSession(null)
          setMessages([])
        }
      }
    } catch {
      alert('删除失败')
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendReply()
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">客服会话</h2>
          <p className="text-gray-500 text-sm mt-1">处理用户咨询，回复客户消息</p>
        </div>
        <button
          onClick={loadSessions}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw size={16} />
          刷新
        </button>
      </div>

      {/* 主内容区 */}
      <div className="card overflow-hidden" style={{ height: 'calc(100vh - 220px)', minHeight: '500px' }}>
        <div className="flex h-full">
          {/* 会话列表 */}
          <div className="w-80 border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">会话列表</h3>
              <p className="text-xs text-gray-500 mt-1">共 {sessions.length} 个会话</p>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center h-32 text-gray-500 text-sm">
                  加载中...
                </div>
              ) : sessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-gray-400">
                  <MessageSquare size={32} className="mb-2 opacity-50" />
                  <p className="text-sm">暂无会话</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => loadSessionMessages(session)}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedSession?.id === session.id
                          ? 'bg-primary-50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <span className="font-medium text-gray-900 text-sm">
                          {session.username}
                        </span>
                        <span className={`badge text-xs ${
                          session.status === 'open' ? 'badge-success' : 'badge-secondary'
                        }`}>
                          {session.status === 'open' ? '进行中' : '已关闭'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-1 mb-1">
                        {session.last_message || '暂无消息'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {session.last_message_at}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 聊天区域 */}
          <div className="flex-1 flex flex-col">
            {selectedSession ? (
              <>
                {/* 聊天头部 */}
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center text-white font-medium">
                      {selectedSession.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{selectedSession.username}</p>
                      <p className="text-xs text-gray-500">
                        {selectedSession.status === 'open' ? '会话进行中' : '会话已关闭'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleStatus(selectedSession)}
                      className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                      title={selectedSession.status === 'open' ? '关闭会话' : '开启会话'}
                    >
                      {selectedSession.status === 'open' ? <Lock size={18} /> : <Unlock size={18} />}
                    </button>
                    <button
                      onClick={() => handleDeleteSession(selectedSession)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="删除会话"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* 消息列表 */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[70%] ${
                        msg.sender === 'admin'
                          ? 'bg-primary-600 text-white rounded-2xl rounded-br-sm'
                          : 'bg-white text-gray-900 rounded-2xl rounded-bl-sm shadow-sm'
                      } px-4 py-2.5`}>
                        <p className="text-sm">{msg.content}</p>
                        <p className={`text-xs mt-1 ${
                          msg.sender === 'admin' ? 'text-primary-200' : 'text-gray-400'
                        }`}>
                          {msg.created_at}
                        </p>
                      </div>
                    </div>
                  ))}
                  {messages.length === 0 && (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                      暂无消息记录
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* 输入区域 */}
                <div className="p-4 border-t border-gray-100">
                  <div className="flex gap-3">
                    <textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder={selectedSession.status === 'closed' ? '会话已关闭，无法回复' : '输入回复内容，按 Enter 发送...'}
                      disabled={selectedSession.status === 'closed'}
                      className="input-field resize-none flex-1 py-2.5"
                      rows={2}
                    />
                    <button
                      onClick={handleSendReply}
                      disabled={!replyContent.trim() || sending || selectedSession.status === 'closed'}
                      className="btn-primary px-5 self-end disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Send size={16} />
                      发送
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                <MessageSquare size={48} className="mb-4 opacity-50" />
                <p className="text-lg font-medium">选择一个会话</p>
                <p className="text-sm mt-1">从左侧列表选择会话查看详情并回复</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}