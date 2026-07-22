/**
 * 智能客服「小归」悬浮组件
 * 实时消息互通 - 用户侧与管理员侧消息同步
 */
import { useState, useRef, useEffect } from 'react'
import { MessageSquare, X, Send, Bot, User, Trash2 } from 'lucide-react'
import { getCustomerServiceResponse } from '@/lib/CustomerService'
import { chatApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { useChat } from '@/context/ChatContext'

interface ChatMsg {
  id?: number
  role: 'bot' | 'user' | 'admin'
  text: string
  created_at?: string
}

const WELCOME_MSG: ChatMsg = {
  role: 'bot',
  text: '你好，我是归衡游戏智能客服「小归」🤖\n专注于《失控进化》相关服务咨询\n有什么可以帮你的吗？',
}

const QUICK_QUESTIONS = ['交易流程', '登录异常', '代练服务', '联系客服']
const POLL_INTERVAL = 1000

/** 后端消息转换 */
const normalize = (m: { id: number; sender: string; content: string; created_at: string }): ChatMsg => ({
  id: m.id,
  role: m.sender as 'user' | 'bot' | 'admin',
  text: m.content,
  created_at: m.created_at,
})

export default function CustomerServiceWidget() {
  const { user, isLoggedIn } = useAuthStore()
  const { isChatOpen, openChat, closeChat } = useChat()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME_MSG])
  const [typing, setTyping] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 用 ref 存 sessionId，避免闭包陷阱
  const sessionIdRef = useRef<number | null>(null)
  const [, forceRender] = useState(0)
  const setSessionId = (id: number | null) => {
    sessionIdRef.current = id
    forceRender(n => n + 1)
  }
  const sessionId = sessionIdRef.current

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // 从后端拉取消息列表（读 ref，永远拿到最新 sessionId）
  const loadFromServer = async () => {
    const sid = sessionIdRef.current
    if (!sid) return
    try {
      const res = await chatApi.getMessages(sid)
      if (!res.success || !Array.isArray(res.messages)) return

      const serverMsgs = res.messages.map(normalize)
      setMessages(serverMsgs.length > 0 ? serverMsgs : [WELCOME_MSG])
    } catch (e) {
      console.error('[客服] 拉取消息失败', e)
    }
  }

  // 创建/复用会话
  const ensureSession = async (): Promise<number | null> => {
    if (sessionIdRef.current) return sessionIdRef.current

    // 尝试从 localStorage 恢复会话
    const stored = localStorage.getItem('guiheng-chat-session')
    if (stored) {
      const sidNum = Number(stored)
      if (!Number.isNaN(sidNum) && sidNum > 0) {
        setSessionId(sidNum)
        return sidNum
      }
    }

    // 创建新会话
    const username = isLoggedIn && user ? user.username : `游客${Date.now().toString().slice(-6)}`
    const userId = isLoggedIn && user ? user.id : null

    try {
      const res = await chatApi.openSession(userId, username)
      if (res.success && res.session?.id) {
        localStorage.setItem('guiheng-chat-session', String(res.session.id))
        setSessionId(res.session.id)
        return res.session.id
      }
    } catch (e) {
      console.error('[客服] 创建会话失败', e)
    }
    return null
  }

  // 打开弹窗时初始化会话 + 启动轮询
  useEffect(() => {
    if (!isChatOpen) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
      return
    }

    // 每次打开时重置 sessionId，确保获取最新会话
    setSessionId(null)

    const initSession = async () => {
      setSessionReady(false)
      const sid = await ensureSession()
      if (sid) {
        setSessionReady(true)
        await loadFromServer()
        // 启动轮询 — loadFromServer 读 ref，不受闭包影响
        pollingRef.current = setInterval(loadFromServer, POLL_INTERVAL)
      }
    }
    initSession()

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChatOpen])

  // 发送消息
  const send = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || typing || !sessionIdRef.current) return

    setTyping(true)
    setInput('')

    // 乐观渲染用户消息
    setMessages(prev => [...prev, { role: 'user', text: trimmed }])

    try {
      // 1. 存储用户消息到后端
      await chatApi.postMessage(sessionIdRef.current!, trimmed, 'user')

      // 2. 获取机器人回复
      const replyArr = getCustomerServiceResponse(trimmed)
      const replyText = replyArr.join('\n')

      // 模拟思考延迟后显示机器人回复
      setTimeout(async () => {
        setMessages(prev => [...prev, { role: 'bot', text: replyText }])

        try {
          await chatApi.postMessage(sessionIdRef.current!, replyText, 'bot')
        } catch (e) {
          console.error('[客服] 存储机器人回复失败', e)
        }

        setTyping(false)
      }, 500)

    } catch (e) {
      console.error('[客服] 发送失败', e)
      setTyping(false)
    }
  }

  return (
    <>
      {/* 悬浮按钮 */}
      {!isChatOpen && (
        <button
          onClick={openChat}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full neon-btn-cyan flex items-center justify-center shadow-neon-cyan animate-float"
          title="联系客服小归"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-neon-green rounded-full animate-pulse" />
        </button>
      )}

      {/* 聊天窗口 */}
      {isChatOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-3rem)] h-[520px] max-h-[calc(100vh-3rem)] glass-strong rounded-xl border border-neon-cyan/30 shadow-glass flex flex-col overflow-hidden animate-fade-in-up">
          {/* 头部 */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-neon-cyan/20 bg-space-900/80">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-neon-cyan to-neon-blue flex items-center justify-center">
                <Bot className="w-4 h-4 text-space-950" />
              </div>
              <div>
                <div className="text-sm font-semibold text-neon-cyan">小归</div>
                <div className="text-[10px] text-neon-green flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-neon-green rounded-full" />
                  {sessionReady ? '在线 · 实时同步' : '连接中...'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {sessionId && (
                <button
                  onClick={async () => {
                    if (!confirm('确定要清空所有聊天记录吗？此操作不可恢复。')) return
                    try {
                      await chatApi.deleteSession(sessionId)
                      localStorage.removeItem('guiheng-chat-session')
                      setSessionId(null)
                      setMessages([WELCOME_MSG])
                    } catch (e) {
                      alert('删除失败：' + (e as Error).message)
                    }
                  }}
                  className="text-zinc-400 hover:text-neon-red transition p-1"
                  title="清空聊天记录"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={closeChat}
                className="text-zinc-400 hover:text-neon-red transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 消息列表 */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div
                key={m.id ?? `msg-${i}`}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} group`}
              >
                <div
                  className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm whitespace-pre-line relative ${
                    m.role === 'user'
                      ? 'bg-gradient-to-br from-neon-cyan to-neon-blue text-space-950 rounded-br-sm'
                      : m.role === 'admin'
                      ? 'bg-blue-600 text-white border border-blue-700 rounded-bl-sm'
                      : 'glass text-zinc-100 rounded-bl-sm border border-neon-cyan/20'
                  }`}
                >
                  {m.role === 'admin' && (
                    <p className="text-[10px] mb-1 opacity-80 flex items-center gap-1">
                      <User className="w-3 h-3" /> 归衡客服 · 人工
                    </p>
                  )}
                  {m.text}
                  {m.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!confirm('确定删除这条消息？')) return
                        chatApi.deleteMessage(m.id!).then(() => {
                          loadFromServer()
                        }).catch(() => alert('删除失败'))
                      }}
                      className={`absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition ${
                        m.role === 'user' || m.role === 'admin'
                          ? 'bg-zinc-700 hover:bg-red-600 text-white'
                          : 'bg-zinc-600 hover:bg-red-600 text-white'
                      }`}
                      title="删除消息"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* 输入状态指示 */}
            {typing && (
              <div className="flex justify-start">
                <div className="glass px-4 py-3 rounded-2xl rounded-bl-sm border border-neon-cyan/20">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-neon-cyan rounded-full animate-blink" />
                    <span className="w-1.5 h-1.5 bg-neon-cyan rounded-full animate-blink" style={{ animationDelay: '0.2s' }} />
                    <span className="w-1.5 h-1.5 bg-neon-cyan rounded-full animate-blink" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 快捷问题 */}
          {messages.filter(m => m.role === 'user').length <= 1 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="px-2.5 py-1 text-xs rounded-full neon-btn-ghost"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* 输入框 */}
          <div className="p-3 border-t border-neon-cyan/20 bg-space-900/80">
            <form
              onSubmit={e => {
                e.preventDefault()
                send(input)
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={sessionReady ? '输入您的问题...' : '正在连接...'}
                disabled={!sessionReady}
                className="flex-1 px-3 py-2 rounded-md neon-input text-sm disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing || !sessionReady}
                className="w-10 h-10 rounded-md neon-btn-cyan flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}