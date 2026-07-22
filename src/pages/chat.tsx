/**
 * 客服会话管理页面
 * 管理员后台 - 实时消息互通
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { adminApi } from '@/lib/api'
import { formatTime } from '@/lib/utils'
import { MessageSquare, User, Clock, CheckCircle, Send, Loader2 } from 'lucide-react'

interface ChatSession {
  id: number
  user_id: number | null
  username: string
  status: 'open' | 'closed'
  last_message: string
  last_message_at: string
  created_at: string
  message_count?: number
}

interface ChatMessage {
  id: number
  session_id: number
  sender: 'user' | 'bot' | 'admin'
  content: string
  created_at: string
  session_username?: string
}

const POLL_INTERVAL = 1000 // 1秒轮询，实现准实时同步

export default function ChatManagePage() {
  const [sessionList, setSessionList] = useState<ChatSession[]>([])
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null)
  const [msgList, setMsgList] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<NodeJS.Timeout | null>(null)

  // 自动滚底
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [msgList])

  // 获取会话列表
  const fetchSessions = useCallback(async () => {
    try {
      const res = await adminApi.chatSessions()
      if (res.success) {
        setSessionList(res.sessions || [])
      }
    } catch (e) {
      console.error('获取会话失败', e)
    }
  }, [])

  // 获取当前会话消息
  const fetchMessages = useCallback(async () => {
    if (!currentSession) return
    try {
      const res = await adminApi.chatSessionMessages(currentSession.id)
      if (res.success) {
        setMsgList(res.messages || [])
      }
    } catch (e) {
      console.error('获取消息失败', e)
    }
  }, [currentSession])

  // 选中会话
  const selectSession = async (item: ChatSession) => {
    setCurrentSession(item)
    setLoading(true)
    try {
      const res = await adminApi.chatSessionMessages(item.id)
      if (res.success) {
        setMsgList(res.messages || [])
      }
    } catch (e) {
      console.error('获取消息失败', e)
    } finally {
      setLoading(false)
    }
  }

  // 发送人工回复
  const sendAdminReply = async () => {
    if (!input.trim() || !currentSession || sending) return

    const text = input.trim()
    setInput('')
    setSending(true)

    try {
      await adminApi.replySession(currentSession.id, text)
      // 立即刷新消息列表
      const res = await adminApi.chatSessionMessages(currentSession.id)
      if (res.success) {
        setMsgList(res.messages || [])
      }
      // 刷新会话列表
      fetchSessions()
    } catch (e) {
      console.error('发送失败', e)
      alert('发送失败，请重试')
    } finally {
      setSending(false)
    }
  }

  // 切换会话状态
  const toggleSessionStatus = async (session: ChatSession) => {
    try {
      const newStatus = session.status === 'open' ? 'closed' : 'open'
      await adminApi.setSessionStatus(session.id, newStatus)
      fetchSessions()
      if (currentSession?.id === session.id) {
        setCurrentSession({ ...session, status: newStatus })
      }
    } catch (e) {
      console.error('状态修改失败', e)
      alert('状态修改失败')
    }
  }

  // 轮询逻辑
  useEffect(() => {
    fetchSessions()

    pollingRef.current = setInterval(() => {
      fetchSessions()
      if (currentSession) {
        fetchMessages()
      }
    }, POLL_INTERVAL)

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [currentSession, fetchSessions, fetchMessages])

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 lg:p-6">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-cyan-400" />
        客服会话管理
      </h1>

      <div className="grid grid-cols-12 gap-4 h-[calc(100vh-180px)]">
        {/* 左侧会话列表 */}
        <div className="col-span-12 lg:col-span-3 bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-zinc-800 font-medium text-zinc-300 flex justify-between items-center">
            全部会话 ({sessionList.length})
          </div>
          <div className="flex-1 overflow-y-auto">
            {sessionList.length === 0 ? (
              <div className="p-6 text-center text-zinc-500">暂无会话数据</div>
            ) : (
              sessionList.map(item => (
                <div
                  key={item.id}
                  onClick={() => selectSession(item)}
                  className={`p-4 border-b border-zinc-800 cursor-pointer transition hover:bg-zinc-800/60 ${
                    currentSession?.id === item.id ? 'bg-zinc-800/80' : ''
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2 font-medium text-sm">
                      <User className="w-3.5 h-3.5 text-cyan-400" />
                      {item.username}
                    </div>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] rounded-full ${
                        item.status === 'open' ? 'bg-green-500/80' : 'bg-zinc-600'
                      }`}
                    >
                      {item.status === 'open' ? '进行中' : '已关闭'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate mb-1">
                    {item.last_message || '暂无消息'}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTime(item.last_message_at || item.created_at)}
                    </span>
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        toggleSessionStatus(item)
                      }}
                      className="hover:text-cyan-400 transition"
                    >
                      {item.status === 'open' ? '关闭会话' : '开启会话'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 右侧聊天区域 */}
        <div className="col-span-12 lg:col-span-9 bg-zinc-900 rounded-xl border border-zinc-800 flex flex-col overflow-hidden">
          {!currentSession ? (
            <div className="flex-1 flex items-center justify-center text-zinc-500">
              请选择左侧会话查看聊天记录
            </div>
          ) : (
            <>
              {/* 头部信息 */}
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                <div className="font-medium text-cyan-300">
                  会话用户：{currentSession.username}
                  <span className="ml-2 text-xs text-zinc-400">
                    {currentSession.user_id ? '登录用户' : '游客临时会话'}
                  </span>
                </div>
                <div className="text-xs text-zinc-400">会话ID：{currentSession.id}</div>
              </div>

              {/* 消息列表 */}
              <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-4">
                {loading ? (
                  <div className="text-center text-zinc-500 py-10">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    加载中...
                  </div>
                ) : msgList.length === 0 ? (
                  <div className="text-center text-zinc-500 py-10">暂无聊天记录</div>
                ) : (
                  msgList.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] px-4 py-2.5 rounded-xl text-sm whitespace-pre-line ${
                          msg.sender === 'user'
                            ? 'bg-zinc-800 text-zinc-100'
                            : msg.sender === 'bot'
                            ? 'bg-cyan-900/40 text-cyan-100 border border-cyan-800/50'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        {msg.sender === 'admin' && (
                          <p className="text-[10px] opacity-80 mb-1 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" /> 人工客服回复
                          </p>
                        )}
                        {msg.content}
                        <p className="text-[10px] opacity-60 mt-1 text-right">
                          {formatTime(msg.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* 输入区域 */}
              <div className="p-4 border-t border-zinc-800">
                <div className="flex gap-3">
                  <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendAdminReply()}
                    placeholder="输入回复内容，回车发送..."
                    disabled={currentSession.status !== 'open' || sending}
                    className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <button
                    onClick={sendAdminReply}
                    disabled={!input.trim() || currentSession.status !== 'open' || sending}
                    className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-lg text-sm transition flex items-center gap-2"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {currentSession.status === 'open' ? '发送回复' : '会话已关闭'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}