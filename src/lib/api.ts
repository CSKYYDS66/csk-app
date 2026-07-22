/**
 * 前端 API 客户端封装
 */

export interface User {
  id: number
  username: string
}

export interface Product {
  id: number
  user_id: number
  username: string
  name: string
  price: number
  category: '代练' | '陪玩'
  description: string
  status: 'active' | 'unlisted'
  created_at: string
}

export interface Message {
  id: number
  content: string
  sender: string
  created_at: string
}

export interface ChatSession {
  id: number
  user_id: number | null
  username: string
  status: 'open' | 'closed'
  last_message: string
  last_message_at: string
  created_at: string
  message_count?: number
}

export interface ChatMessage {
  id: number;
  session_id: number;
  sender: 'user' | 'bot' | 'admin';
  content: string;
  created_at: string;
  session_username?: string;
}

export interface AdminUserRow {
  id: number;
  username: string;
  password: string;
  created_at: string;
  product_count?: number;
}

/**
 * 读取当前持久化的登录态（currentUser + sessionType + userToken）
 * 仅浏览器侧访问，避免 SSR 报错
 */
const isBrowser = typeof window !== 'undefined'
const CURRENT_USER_KEY = 'currentUser'
const SESSION_KEY = 'sessionType'
const TOKEN_KEY = 'userToken'

interface CurrentUser {
  id: number
  username: string
}

function readCurrentUser(): CurrentUser | null {
  if (!isBrowser) return null
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CurrentUser>
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.id === 'number' &&
      parsed.id > 0
    ) {
      return { id: parsed.id, username: parsed.username }
    }
    return null
  } catch {
    return null
  }
}

function readSessionType(): 'user' | 'admin' | null {
  if (!isBrowser) return null
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw === 'admin' || raw === 'user') return raw
    return null
  } catch {
    return null
  }
}

function readToken(): string | null {
  if (!isBrowser) return null
  return localStorage.getItem(TOKEN_KEY) || null
}

/**
 * 通用 API 请求：
 * - 自动从 localStorage 读取当前登录态并附加 X-User-Id / X-Username / X-Session-Type 头
 * - 同步附带 Authorization: Bearer <token>
 * - 401 时友好化错误信息，提示重新登录
 */

// 后端 API 基础地址
// - 开发模式：通过 Vite proxy 代理，使用相对路径 /api
// - 生产模式：优先使用 VITE_API_BASE_URL 环境变量，否则回退到当前域名的 /api
const API_BASE_URL = (() => {
  const envUrl = import.meta.env.VITE_API_BASE_URL as string | undefined
  if (envUrl) {
    return envUrl.replace(/\/$/, '')
  }
  return ''
})()

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const currentUser = readCurrentUser()
  const sessionType = readSessionType()
  const token = readToken()

  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (currentUser) {
    baseHeaders['X-User-Id'] = String(currentUser.id)
    baseHeaders['X-Username'] = currentUser.username
  }
  if (sessionType) {
    baseHeaders['X-Session-Type'] = sessionType
  }
  if (token) {
    baseHeaders['Authorization'] = `Bearer ${token}`
  }

  const fullUrl = API_BASE_URL ? `${API_BASE_URL}${url}` : url

  const res = await fetch(fullUrl, {
    ...options,
    headers: {
      ...baseHeaders,
      ...(options?.headers as Record<string, string> | undefined),
    },
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const msg =
      typeof data.message === 'string'
        ? data.message
        : `HTTP ${res.status}`
    // 401 / 用户信息缺失 → 友好化
    if (res.status === 401 || msg.includes('用户信息缺失')) {
      throw new Error('登录状态已失效，请重新登录后再操作')
    }
    throw new Error(msg)
  }
  return data as unknown as T
}

// ===== 认证 API =====
export const authApi = {
  register: (username: string, password: string) =>
    request<{ success: boolean; message: string; user?: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<{ success: boolean; message: string; token?: string; user?: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
}

// ===== 商品 API =====
export const productApi = {
  list: (category?: '代练' | '陪玩') =>
    request<{ success: boolean; products: Product[] }>(
      `/api/products${category ? `?category=${encodeURIComponent(category)}` : ''}`,
    ),

  my: (userId?: number, username?: string) => {
    const qs = username
      ? `username=${encodeURIComponent(username)}`
      : userId
        ? `userId=${userId}`
        : ''
    return request<{ success: boolean; products: Product[] }>(`/api/products/my${qs ? `?${qs}` : ''}`)
  },

  create: (data: {
    name: string
    price: number
    category: '代练' | '陪玩'
    description: string
    userId: number
    username: string
  }) =>
    request<{ success: boolean; message: string; product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  remove: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/products/${id}`, { method: 'DELETE' }),

  /**
   * 上架前的兜底：先确保后端 users 表有该用户（无则写入占位）
   * 正常 path 不依赖此接口，后端 POST /api/products 内部也会兜底
   */
  ensureUser: (username: string) =>
    request<{ success: boolean; userId?: number; created?: boolean; message?: string }>(
      '/api/products/_ensure_user',
      {
        method: 'POST',
        body: JSON.stringify({ username }),
      },
    ),

  adminAll: () =>
    request<{ success: boolean; products: Product[] }>(`/api/products/admin/all`),

  unlist: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/products/${id}/unlist`, {
      method: 'PATCH',
    }),

  relist: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/products/${id}/relist`, {
      method: 'PATCH',
    }),
}

// ===== 后台 API =====
export const adminApi = {
  login: (username: string, password: string) =>
    request<{ success: boolean; message: string; token?: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  messages: () =>
    request<{ success: boolean; messages: Message[] }>('/api/admin/messages'),

  addMessage: (content: string) =>
    request<{ success: boolean; message: Message }>('/api/admin/messages', {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  removeMessage: (id: number) =>
    request<{ success: boolean }>(`/api/admin/messages/${id}`, { method: 'DELETE' }),

  stats: () =>
    request<{
      success: boolean
      stats: {
        users: number
        activeProducts: number
        unlistedProducts: number
        sessions: number
        chatMessages: number
        messages: number
      }
    }>('/api/admin/stats'),

  // 客服会话
  chatSessions: () =>
    request<{ success: boolean; sessions: ChatSession[] }>('/api/admin/chat/sessions'),

  allChatMessages: (limit?: number) =>
    request<{ success: boolean; messages: ChatMessage[] }>(
      `/api/admin/chat/messages${limit ? `?limit=${limit}` : ''}`,
    ),

  chatSessionMessages: (id: number) =>
    request<{
      success: boolean
      session: ChatSession
      messages: ChatMessage[]
    }>(`/api/admin/chat/sessions/${id}/messages`),

  replySession: (id: number, content: string) =>
    request<{ success: boolean; message: ChatMessage }>(
      `/api/admin/chat/sessions/${id}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
    ),

  setSessionStatus: (id: number, status: 'open' | 'closed') =>
    request<{ success: boolean; message: string }>(
      `/api/admin/chat/sessions/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),

  deleteSession: (id: number) =>
    request<{ success: boolean; message: string }>(
      `/api/admin/chat/sessions/${id}`,
      { method: 'DELETE' },
    ),

  deleteMessage: (messageId: number) =>
    request<{ success: boolean; message: string }>(
      `/api/chat/message/${messageId}`,
      { method: 'DELETE' },
    ),
}

// ===== 用户管理 API =====
export interface UserProfile {
  id: number
  username: string
  avatar: string
  created_at: string
}

export const userApi = {
  list: () =>
    request<{
      success: boolean
      users: AdminUserRow[]
      message?: string
    }>('/api/users'),

  remove: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/users/${id}`, { method: 'DELETE' }),

  /**
   * 获取用户资料（含头像）
   * GET /api/users/profile?username=xxx
   */
  getProfile: (username: string) =>
    request<{ success: boolean; user: UserProfile }>(
      `/api/users/profile?username=${encodeURIComponent(username)}`,
    ),

  /**
   * 更新当前登录用户头像
   * POST /api/users/avatar  body: { avatar: "data:image/...;base64,..." }
   */
  updateAvatar: (avatar: string) =>
    request<{ success: boolean; message: string; avatar: string }>('/api/users/avatar', {
      method: 'POST',
      body: JSON.stringify({ avatar }),
    }),
}

// ===== 客服聊天 API（用户侧） =====
export const chatApi = {
  openSession: (userId: number | null, username: string) =>
    request<{ success: boolean; session: ChatSession; created: boolean }>(
      '/api/chat/session',
      {
        method: 'POST',
        body: JSON.stringify({ userId, username }),
      },
    ),

  postMessage: (sessionId: number, content: string, sender: 'user' | 'bot') =>
    request<{ success: boolean; message: ChatMessage }>('/api/chat/message', {
      method: 'POST',
      body: JSON.stringify({ sessionId, content, sender }),
    }),

  getMessages: (sessionId: number) =>
    request<{ success: boolean; messages: ChatMessage[] }>(
      `/api/chat/session/${sessionId}/messages`,
    ),

  deleteSession: (sessionId: number) =>
    request<{ success: boolean; message: string }>(
      `/api/chat/session/${sessionId}`,
      { method: 'DELETE' },
    ),

  deleteMessage: (messageId: number) =>
    request<{ success: boolean; message: string }>(
      `/api/chat/message/${messageId}`,
      { method: 'DELETE' },
    ),
}

// ===== 订单与支付 API =====
export interface Order {
  id: number
  order_no: string
  product_id: number
  product_name: string
  price: number
  buyer_id: number | null
  buyer_username: string
  seller_username: string
  status: 'pending' | 'verifying' | 'paid' | 'cancelled'
  pay_method: string
  transaction_id: string
  created_at: string
  paid_at: string
  payment_screenshot: string
}

export const orderApi = {
  create: (productId: number) =>
    request<{ success: boolean; order: Order }>('/api/orders/create', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),

  payH5: (orderNo: string) =>
    request<{ success: boolean; message: string; orderNo: string; transactionId?: string; mwebUrl?: string }>(
      '/api/payment/h5',
      {
        method: 'POST',
        body: JSON.stringify({ orderNo }),
      },
    ),

  get: (orderNo: string) =>
    request<{ success: boolean; order: Order }>(`/api/orders/${orderNo}`),

  myOrders: (username: string) =>
    request<{ success: boolean; orders: Order[] }>(
      `/api/orders/my/list?username=${encodeURIComponent(username)}`,
    ),

  completeOrder: (orderNo: string) =>
    request<{ success: boolean; message: string }>(
      `/api/orders/complete/${orderNo}`,
      { method: 'POST' },
    ),

  saleRecords: () =>
    request<{ success: boolean; records: SaleRecord[] }>('/api/orders/sale/list'),

  adminOrders: () =>
    request<{ success: boolean; orders: Order[] }>('/api/orders/admin/list'),

  deleteOrder: (orderNo: string) =>
    request<{ success: boolean; message: string }>(
      `/api/orders/admin/${orderNo}`,
      { method: 'DELETE' },
    ),
}

export interface SaleRecord {
  id: number
  order_no: string
  product_id: number
  product_name: string
  price: number
  buyer_id: number | null
  buyer_username: string
  seller_username: string
  created_at: string
  completed_at: string
}

// ===== 订单聊天 API（独立于智能客服） =====
export interface OrderChatSession {
  id: number
  order_no: string
  buyer_id: number | null
  buyer_username: string
  product_name: string
  status: string
  last_message: string
  last_message_at: string
  created_at: string
}

export interface OrderChatMessage {
  id: number
  session_id: number
  sender: 'user' | 'admin'
  content: string
  image_url: string
  created_at: string
}

export const orderChatApi = {
  openSession: (params: { orderNo: string; buyerId: number | null; buyerUsername: string; productName: string }) =>
    request<{ success: boolean; session: OrderChatSession; created: boolean }>(
      '/api/order-chat/session',
      { method: 'POST', body: JSON.stringify(params) },
    ),

  sendMessage: (sessionId: number, content: string, sender: 'user' | 'admin', imageUrl?: string) =>
    request<{ success: boolean; message: OrderChatMessage }>(
      '/api/order-chat/message',
      { method: 'POST', body: JSON.stringify({ sessionId, content, sender, imageUrl }) },
    ),

  getMessages: (sessionId: number) =>
    request<{ success: boolean; messages: OrderChatMessage[] }>(
      `/api/order-chat/session/${sessionId}/messages`,
    ),

  getSession: (sessionId: number) =>
    request<{ success: boolean; session: OrderChatSession }>(
      `/api/order-chat/session/${sessionId}`,
    ),

  deleteMessage: (messageId: number) =>
    request<{ success: boolean; message: string }>(
      `/api/order-chat/message/${messageId}`,
      { method: 'DELETE' },
    ),

  deleteSession: (sessionId: number) =>
    request<{ success: boolean; message: string }>(
      `/api/order-chat/session/${sessionId}`,
      { method: 'DELETE' },
    ),

  allSessions: () =>
    request<{ success: boolean; sessions: (OrderChatSession & { message_count: number })[] }>(
      '/api/order-chat/sessions',
    ),
}

// ===== 微信二维码支付 API =====
export const paymentApi = {
  getQrcode: () =>
    request<{ success: boolean; qrcode: string }>('/api/payment/qrcode'),

  uploadScreenshot: (orderNo: string, image: string) =>
    request<{ success: boolean; message: string }>(
      `/api/payment/screenshot/${orderNo}`,
      {
        method: 'POST',
        body: JSON.stringify({ image }),
      },
    ),

  confirmPayment: (orderNo: string) =>
    request<{ success: boolean; message: string }>(
      `/api/payment/confirm/${orderNo}`,
      {
        method: 'POST',
      },
    ),

  updateQrcode: (qrcode: string) =>
    request<{ success: boolean; message: string }>('/api/payment/qrcode', {
      method: 'POST',
      body: JSON.stringify({ qrcode }),
    }),
}

// ===== 后台2 API（两层认证 + 收款码管理） =====
export const admin2Api = {
  login: (username: string, password: string) =>
    request<{ success: boolean; message: string }>('/api/admin2/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  verify: (username: string, password: string) =>
    request<{ success: boolean; message: string; token?: string }>('/api/admin2/verify', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
}
