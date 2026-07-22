/**
 * 嵌入式后台 · 聊天消息详情页
 * - 每一个注册客户（按 username 聚合）展示为一个独立的聊天框
 * - 每个聊天框内消息从下到上展示（最新消息贴在底部，旧的往上滚）
 * - 顶部有整体刷新按钮
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import AdminDetailLayout from './AdminDetailLayout';
import { adminApi, type ChatMessage } from '@/lib/api';
import { RefreshCw, MessageSquare, Loader2, User as UserIcon, X, Trash2 } from 'lucide-react';

interface SessionBlock {
  sessionId: number;
  username: string;
  status: string;
  lastMessageAt: string;
  messages: ChatMessage[];
}

export default function ChatMessagesDetail() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.allChatMessages(500);
      if (res.success) setMessages(res.messages || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // 按 sessionId 分组，每个会话/客户一份独立聊天框
  const blocks: SessionBlock[] = useMemo(() => {
    const map = new Map<number, SessionBlock>();
    for (const m of messages) {
      const sid = m.session_id;
      let block = map.get(sid);
      if (!block) {
        block = {
          sessionId: sid,
          username: m.session_username || `客户#${sid}`,
          status: 'open',
          lastMessageAt: m.created_at,
          messages: [],
        }
        map.set(sid, block);
      }
      block.messages.push(m);
      // last_message_at 取最新
      if (m.created_at > block.lastMessageAt) block.lastMessageAt = m.created_at;
    }
    // 每个 block 内部消息按 created_at 升序（展示时新消息在底部）
    for (const b of map.values()) {
      b.messages.sort((a, b2) => a.created_at.localeCompare(b2.created_at))
    }
    // block 之间按最后一条消息时间倒序
    return Array.from(map.values()).sort((a, b) =>
      b.lastMessageAt.localeCompare(a.lastMessageAt),
    )
  }, [messages])

  // 用户输入会话框滚动到底部
  const scrollToBottom = (el: HTMLDivElement | null) => {
    if (el) {
      // 用 requestAnimationFrame 等布局完成
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight
      })
    }
  }

  return (
    <AdminDetailLayout
      title="聊天消息"
      subtitle={`按客户分组的全局聊天记录 · 共 ${blocks.length} 位客户`}
      actions={
        <button
          onClick={load}
          className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 flex items-center gap-1"
        >
          <RefreshCw size={14} />
          刷新
        </button>
      }
    >
      <div>
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> 加载中...
          </div>
        ) : blocks.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">
            <MessageSquare size={36} className="mx-auto mb-2 opacity-40" />
            暂无聊天消息
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {blocks.map((b) => (
              <SessionChatBox key={b.sessionId} block={b} onMount={scrollToBottom} onReload={load} />
            ))}
          </div>
        )}
      </div>
    </AdminDetailLayout>
  );
}

/* 单个客户聊天框 */
function SessionChatBox({
  block,
  onMount,
  onReload,
}: {
  block: SessionBlock;
  onMount: (el: HTMLDivElement | null) => void;
  onReload: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // 每次 messages 变化后自动滚到最底
  useEffect(() => {
    onMount(scrollRef.current);
  }, [block.messages, onMount]);

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden flex flex-col h-[420px]">
      {/* 客户头部 */}
      <div className="px-4 py-2.5 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50 flex items-center gap-3 flex-shrink-0">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-medium text-sm">
          {block.username.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{block.username}</p>
          <p className="text-[10px] text-gray-500">
            会话 #{block.sessionId} · {block.messages.length} 条消息 · 最近 {block.lastMessageAt}
          </p>
        </div>
        <UserIcon size={14} className="text-gray-400" />
        <button
          onClick={() => {
            if (!confirm(`确定删除与「${block.username}」的整个对话吗？所有消息将被清除，此操作不可恢复。`)) return
            adminApi.deleteSession(block.sessionId).then(() => {
              onReload()
            }).catch(() => alert('删除对话失败'))
          }}
          className="ml-1 p-1 rounded hover:bg-red-100 text-gray-500 hover:text-red-600 transition flex-shrink-0"
          title="删除整个对话"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* 消息区 · 聊天框: 消息从下到上展示（最新在底部）*/}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50"
      >
        {block.messages.map((m) => {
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
                  {isAdmin ? '管理员' : isBot ? '小归(机器人)' : block.username}{' '}
                  · {m.created_at}
                </div>
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
                <button
                  onClick={() => {
                    if (!confirm('确定删除这条消息？')) return
                    adminApi.deleteMessage(m.id).then(() => {
                      onReload()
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
        {block.messages.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-xs">该客户暂未发消息</div>
        )}
      </div>

      {/* 底部输入区（占位提示，详情页不提供回复） */}
      <div className="px-3 py-2 border-t border-gray-200 bg-gray-100 text-[11px] text-gray-500 flex items-center gap-2 flex-shrink-0">
        <MessageSquare size={12} />
        <span>请到「客服会话」页对客户进行回复</span>
      </div>
    </div>
  );
}
