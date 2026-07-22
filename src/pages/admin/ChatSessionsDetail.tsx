/**
 * 嵌入式后台 · 客服会话详情页
 *
 * 功能要点：
 * 1. 顶部 tab 切换「会话视图」与「分组视图」
 *    - 会话视图：左侧会话列表 + 右侧按点击顺序向下延伸堆叠多个独立聊天框
 *      （每个会话对应一个独立的 GroupedChatBox）
 *    - 分组视图：每客户一个独立聊天框网格（每个框都可以直接回复）
 * 2. 两种视图中消息均按时间正序展示，**最新消息从下往上推（聊天框底部对齐）**
 * 3. 每 2 秒轮询：
 *    - 会话列表自动刷新新会话与最新消息时间
 *    - 已展开的会话聊天框全部参与轮询，保证管理员回复实时下发到客户
 *    - 客户端 CustomerServiceWidget 也使用同一接口拉取，保证管理员回复
 *      可以实时显示给客户
 */
import { useEffect, useRef, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { adminApi, type ChatSession, type ChatMessage } from '@/lib/api';
import {
  MessageSquare,
  Send,
  Loader2,
  User as UserIcon,
  LayoutList,
  LayoutGrid,
  X,
  Trash2,
} from 'lucide-react';

type ViewTab = 'list' | 'group';
const POLL_INTERVAL = 2000;

export default function ChatSessionsDetail() {
  const [tab, setTab] = useState<ViewTab>('list');
  return (
    <AdminDetailLayout
      title="客服会话"
      subtitle="实时双向同步：点击左侧会话向下延伸一个独立聊天窗口，可堆叠多会话"
      actions={
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setTab('list')}
            className={`px-3 py-1.5 text-sm rounded-md flex items-center gap-1 ${
              tab === 'list'
                ? 'bg-white shadow text-blue-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <LayoutList size={14} />
            会话视图
          </button>
          <button
            onClick={() => setTab('group')}
            className={`px-3 py-1.5 text-sm rounded-md flex items-center gap-1 ${
              tab === 'group'
                ? 'bg-white shadow text-blue-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <LayoutGrid size={14} />
            分组视图
          </button>
        </div>
      }
    >
      {tab === 'list' ? <SessionListView /> : <GroupedView />}
    </AdminDetailLayout>
  );
}

/* ============ 会话视图：左侧列表 + 右侧堆叠下延式聊天框 ============ */
function SessionListView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const pickedIdsRef = useRef<number[]>([]);

  // 同步 pickedIds 到 ref（用于轮询闭包）
  useEffect(() => {
    pickedIdsRef.current = pickedIds;
  }, [pickedIds]);

  const loadSessions = async () => {
    try {
      const res = await adminApi.chatSessions();
      if (!res.success) return
      const next = res.sessions
      setSessions(next)
      // 清理 pickedIds 中已被删除的会话
      const nextIds = new Set(next.map((s) => s.id))
      setPickedIds((prev) => prev.filter((id) => nextIds.has(id)))
    } catch (e) {
      console.error('加载会话失败', e)
    } finally {
      setLoadingList(false)
    }
  };

  // 初次加载
  useEffect(() => {
    loadSessions()
  }, [])

  // 轮询：会话列表 + 已展开会话消息
  useEffect(() => {
    const tick = async () => {
      await loadSessions()
      const ids = pickedIdsRef.current
      // 已展开的会话分别拉一次最新
      await Promise.all(
        ids.map((id) =>
          adminApi
            .chatSessionMessages(id)
            .then(() => undefined)
            .catch(() => undefined),
        ),
      )
    }
    tick()
    const timer = window.setInterval(tick, POLL_INTERVAL)
    return () => window.clearInterval(timer)
  }, [])

  const togglePick = (id: number) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleDeleteSession = async (id: number) => {
    if (!confirm('确定要删除该会话及所有消息吗？此操作不可恢复。')) return
    try {
      await adminApi.deleteSession(id)
      setPickedIds((prev) => prev.filter((x) => x !== id))
      await loadSessions()
    } catch (e) {
      alert('删除失败：' + (e as Error).message)
    }
  }

  const pickedSessions = sessions.filter((s) => pickedIds.includes(s.id))

  return (
    <div className="flex h-[calc(100vh-220px)] min-h-[500px] border border-gray-200 rounded-lg overflow-hidden">
      {/* 左侧列表 */}
      <div className="w-72 border-r border-gray-200 flex flex-col bg-gray-50 flex-shrink-0">
        <div className="p-3 border-b border-gray-200 bg-white flex items-center justify-between">
          <div className="text-sm font-semibold">会话列表</div>
          <span className="text-[10px] text-gray-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            实时
          </span>
        </div>
        {pickedIds.length > 0 && (
          <div className="px-3 py-2 bg-blue-50 border-b border-blue-100 text-[11px] text-blue-600">
            已展开 <b>{pickedIds.length}</b> 个会话，再次点击收起
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <div className="p-4 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> 加载中...
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">暂无会话</div>
          ) : (
            sessions.map((session) => {
              const picked = pickedIds.includes(session.id)
              return (
                <button
                  key={session.id}
                  onClick={() => togglePick(session.id)}
                  className={`w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-white transition ${
                    picked ? 'bg-white border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-900 text-sm truncate">
                      {session.username}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        session.status === 'open'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {session.status === 'open' ? '进行中' : '已关闭'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-1 mb-1">
                    {session.last_message || '暂无消息'}
                  </p>
                  <p className="text-[10px] text-gray-400">{session.last_message_at}</p>
                  <div className="flex justify-end mt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteSession(session.id)
                      }}
                      className="text-gray-400 hover:text-red-500 transition p-1 rounded hover:bg-red-50"
                      title="删除会话"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* 右侧：堆叠的下延聊天框（每个会话一个完整 GroupedChatBox） */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {pickedSessions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400">
            <MessageSquare size={48} className="mb-3 opacity-40" />
            <p>点击左侧任一会话，下方会展开一个独立聊天窗口</p>
            <p className="text-xs mt-1">可点击多个会话同时展开，按时间顺序向下排列</p>
          </div>
        ) : (
          pickedSessions.map((session) => (
            <PickedChatBox
              key={session.id}
              session={session}
              onClose={() => togglePick(session.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}

/* 单个被"按下"的会话 → 一个完整独立聊天框 */
function PickedChatBox({
  session,
  onClose,
}: {
  session: ChatSession;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const res = await adminApi.chatSessionMessages(session.id);
      if (!res.success) return
      const next = res.messages || []
      setMessages((prev) => {
        if (
          prev.length !== next.length ||
          prev.some((m, i) => m.id !== next[i]?.id)
        ) {
          return next
        }
        return prev
      })
    } catch (e) {
      console.error(e)
    }
  };

  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_INTERVAL)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id])

  useEffect(() => {
    if (scrollRef.current) {
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
      })
    }
  }, [messages])

  const handleSend = async () => {
    const text = reply.trim()
    if (!text) return
    setSending(true)
    try {
      const res = await adminApi.replySession(session.id, text)
      if (res.success) {
        const newMsg = res.message
        if (newMsg && typeof newMsg === 'object' && 'id' in newMsg) {
          setMessages((prev) => [...prev, newMsg as ChatMessage])
        }
        setReply('')
      } else {
        alert('回复失败')
      }
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  const accountIdBadge =
    session.user_id !== null && session.user_id !== undefined
      ? `ID#${session.user_id}`
      : `游客#${session.id}`

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden flex flex-col shadow-sm">
      {/* 头部：账号 ID + 用户名 + 关闭 */}
      <div className="px-4 py-2.5 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50 flex items-center gap-3 flex-shrink-0">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-medium text-sm">
          {session.username.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate flex items-center gap-1">
            <span>{session.username}</span>
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-100 text-blue-700"
              title="账号 ID"
            >
              {accountIdBadge}
            </span>
          </p>
          <p className="text-[10px] text-gray-500 truncate">
            会话 #{session.id} · {messages.length} 条消息 · 最近 {session.last_message_at}
          </p>
        </div>
        <span className="text-[10px] text-emerald-600 flex items-center gap-1 flex-shrink-0">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          实时
        </span>
        <button
          onClick={async () => {
            if (!confirm('确定要删除该会话及所有消息吗？')) return
            try {
              await adminApi.deleteSession(session.id)
              onClose()
            } catch (e) {
              alert('删除失败：' + (e as Error).message)
            }
          }}
          title="删除该会话"
          className="ml-2 p-1 rounded hover:bg-red-100 text-gray-500 hover:text-red-600 flex-shrink-0"
        >
          <Trash2 size={16} />
        </button>
        <button
          onClick={onClose}
          title="收起该会话"
          className="ml-1 p-1 rounded hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex-shrink-0"
        >
          <X size={16} />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="h-[360px] overflow-y-auto px-3 py-3 space-y-2 bg-gray-50"
      >
        {messages.map((m) => {
          const isAdmin = m.sender === 'admin'
          const isBot = m.sender === 'bot'
          return (
            <div
              key={m.id}
              className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} group`}
            >
              <div
                className={`max-w-[80%] px-3 py-2 rounded-lg text-sm relative ${
                  isAdmin
                    ? 'bg-blue-600 text-white'
                    : isBot
                      ? 'bg-amber-50 border border-amber-200 text-amber-900'
                      : 'bg-white border border-gray-200 text-gray-900'
                }`}
              >
                <div
                  className={`text-[10px] mb-0.5 ${
                    isAdmin ? 'text-blue-100' : 'text-gray-500'
                  }`}
                >
                  {isAdmin ? '管理员' : isBot ? '小归(机器人)' : session.username} ·{' '}
                  {m.created_at}
                </div>
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
                <button
                  onClick={() => {
                    if (!confirm('确定删除这条消息？')) return
                    adminApi.deleteMessage(m.id).then(() => {
                      load()
                    }).catch(() => alert('删除失败'))
                  }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-gray-700 hover:bg-red-600 text-white"
                  title="删除消息"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          )
        })}
        {messages.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-xs flex flex-col items-center gap-1">
            <UserIcon size={20} className="opacity-40" />
            等待客户发言...
          </div>
        )}
      </div>

      <div className="p-2 border-t border-gray-200 flex gap-2 flex-shrink-0">
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend()
          }}
          placeholder="回复客户..."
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
    </div>
  )
}

/* ============ 分组视图：每客户一个独立聊天框（保留为兜底） ============ */
function GroupedView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await adminApi.chatSessions();
      if (res.success) setSessions(res.sessions);
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_INTERVAL);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div>
      <div className="mb-3 text-xs text-gray-500 flex items-center gap-2">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
        每 2 秒自动拉取最新会话
      </div>
      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> 加载中...
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">
          <MessageSquare size={48} className="mx-auto mb-3 opacity-40" />
          暂无会话
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {sessions.map((session) => (
            <GroupedChatBox key={session.id} session={session} />
          ))}
        </div>
      )}
    </div>
  );
}

/* 单个客户的独立聊天框（分组视图） */
function GroupedChatBox({ session }: { session: ChatSession }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const res = await adminApi.chatSessionMessages(session.id);
      if (!res.success) return
      const next = res.messages || []
      setMessages((prev) => {
        if (
          prev.length !== next.length ||
          prev.some((m, i) => m.id !== next[i]?.id)
        ) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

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
      const res = await adminApi.replySession(session.id, text);
      if (res.success) {
        const newMsg = res.message;
        if (newMsg && typeof newMsg === 'object' && 'id' in newMsg) {
          setMessages((prev) => [...prev, newMsg as ChatMessage]);
        }
        setReply('');
      } else {
        alert('回复失败');
      }
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden flex flex-col h-[420px]">
      <div className="px-4 py-2.5 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50 flex items-center gap-3 flex-shrink-0">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-medium text-sm">
          {session.username.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate flex items-center gap-1">
            <span>{session.username}</span>
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-100 text-blue-700"
              title="账号 ID"
            >
              {session.user_id !== null && session.user_id !== undefined
                ? `ID#${session.user_id}`
                : `游客#${session.id}`}
            </span>
          </p>
          <p className="text-[10px] text-gray-500 truncate">
            会话 #{session.id} · {messages.length} 条消息 · 最近 {session.last_message_at}
          </p>
        </div>
        <span className="text-[10px] text-emerald-600 flex items-center gap-1 flex-shrink-0">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          实时
        </span>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50"
      >
        {messages.map((m) => {
          const isAdmin = m.sender === 'admin';
          const isBot = m.sender === 'bot';
          return (
            <div
              key={m.id}
              className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} group`}
            >
              <div
                className={`max-w-[80%] px-3 py-2 rounded-lg text-sm relative ${
                  isAdmin
                    ? 'bg-blue-600 text-white'
                    : isBot
                      ? 'bg-amber-50 border border-amber-200 text-amber-900'
                      : 'bg-white border border-gray-200 text-gray-900'
                }`}
              >
                <div
                  className={`text-[10px] mb-0.5 ${
                    isAdmin ? 'text-blue-100' : 'text-gray-500'
                  }`}
                >
                  {isAdmin ? '管理员' : isBot ? '小归(机器人)' : session.username} ·{' '}
                  {m.created_at}
                </div>
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
                <button
                  onClick={() => {
                    if (!confirm('确定删除这条消息？')) return
                    adminApi.deleteMessage(m.id).then(() => {
                      load()
                    }).catch(() => alert('删除失败'))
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
            等待客户发言...
          </div>
        )}
      </div>

      <div className="p-2 border-t border-gray-200 flex gap-2 flex-shrink-0">
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend()
          }}
          placeholder="回复客户..."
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
    </div>
  );
}
