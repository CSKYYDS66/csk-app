/**
 * 订单聊天组件 — 独立于智能客服
 * 用户侧：在"我的购买"页面点击订单聊天按钮后弹出
 * 与后台"已下单"页面的对话功能互通，消息不会出现在智能客服中
 */
import { useState, useRef, useEffect } from 'react'
import { X, Send, ShoppingBag, Image as ImageIcon } from 'lucide-react'
import { orderChatApi, type OrderChatMessage } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

interface OrderChatWidgetProps {
  orderNo: string
  productName: string
  onClose: () => void
}

const POLL_INTERVAL = 2000

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function OrderChatWidget({ orderNo, productName, onClose }: OrderChatWidgetProps) {
  const { user } = useAuthStore()
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [messages, setMessages] = useState<OrderChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // 初始化会话
  useEffect(() => {
    const init = async () => {
      try {
        const res = await orderChatApi.openSession({
          orderNo,
          buyerId: user?.id ?? null,
          buyerUsername: user?.username || '未知用户',
          productName,
        })
        if (res.success && res.session?.id) {
          setSessionId(res.session.id)
          await loadMessages(res.session.id)
          pollingRef.current = setInterval(() => loadMessages(res.session.id), POLL_INTERVAL)
        }
      } catch (e) {
        console.error('[订单聊天] 初始化失败', e)
      } finally {
        setLoading(false)
      }
    }
    init()

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNo])

  const loadMessages = async (sid: number) => {
    try {
      const res = await orderChatApi.getMessages(sid)
      if (res.success) {
        setMessages(prev => {
          const next = res.messages || []
          if (prev.length !== next.length || prev.some((m, i) => m.id !== next[i]?.id)) {
            return next
          }
          return prev
        })
      }
    } catch (e) {
      console.error('[订单聊天] 拉取消息失败', e)
    }
  }

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || sending || !sessionId) return

    setSending(true)
    setInput('')

    try {
      const res = await orderChatApi.sendMessage(sessionId, text, 'user')
      if (res.success && res.message) {
        setMessages(prev => [...prev, res.message])
      }
    } catch (e) {
      console.error('[订单聊天] 发送失败', e)
      alert('发送失败')
    } finally {
      setSending(false)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !sessionId) return

    // 限制 3MB
    if (file.size > 3 * 1024 * 1024) {
      alert('图片不能超过 3MB')
      e.target.value = ''
      return
    }

    setSending(true)
    try {
      const dataUrl = await readFileAsDataURL(file)
      const res = await orderChatApi.sendMessage(sessionId, '', 'user', dataUrl)
      if (res.success && res.message) {
        setMessages(prev => [...prev, res.message])
      }
    } catch (e) {
      console.error('[订单聊天] 图片发送失败', e)
      alert('图片发送失败')
    } finally {
      setSending(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md h-[600px] max-h-[calc(100vh-2rem)] flex flex-col overflow-hidden shadow-2xl">
        {/* 头部 */}
        <div className="px-4 py-3 border-b flex items-center justify-between bg-gradient-to-r from-blue-500 to-purple-500 text-white">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{productName}</div>
              <div className="text-[10px] opacity-80 truncate">订单号：{orderNo}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded transition flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 消息区 */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50">
          {loading ? (
            <div className="text-center py-8 text-gray-400 text-sm">连接中...</div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>暂无消息，发送一条消息开始对话</p>
              <p className="text-xs mt-1">卖家/管理员将在此回复您</p>
            </div>
          ) : (
            messages.map(m => {
              const isUser = m.sender === 'user'
              return (
                <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                      isUser
                        ? 'bg-blue-500 text-white rounded-br-sm'
                        : 'bg-white border border-gray-200 text-gray-900 rounded-bl-sm'
                    }`}
                  >
                    <div className={`text-[10px] mb-0.5 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
                      {isUser ? '我' : '卖家/管理员'} · {m.created_at}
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
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* 输入区 */}
        <div className="p-3 border-t bg-white">
          <div className="flex gap-2 items-center">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || !sessionId}
              className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-md transition disabled:opacity-40 flex-shrink-0"
              title="发送图片"
            >
              <ImageIcon className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSend() }}
              placeholder="输入消息..."
              disabled={sending || !sessionId}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || sending || !sessionId}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition disabled:opacity-40 flex items-center gap-1 text-sm"
            >
              <Send className="w-4 h-4" />
              发送
            </button>
          </div>
        </div>
      </div>

      {/* 图片预览 */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4"
          onClick={() => setPreviewImage(null)}
        >
          <img src={previewImage} alt="预览" className="max-w-full max-h-full object-contain rounded" />
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/20 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  )
}
