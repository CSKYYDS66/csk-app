// API 请求封装
const BASE_URL = '/api';

export interface Product {
  id: number;
  user_id: number;
  username: string;
  name: string;
  price: number;
  category: '代练' | '陪玩' | string;
  description: string;
  status: 'active' | 'unlisted' | string;
  created_at: string;
}

export interface AdminStats {
  users: number;
  activeProducts: number;
  unlistedProducts: number;
  sessions: number;
  chatMessages: number;
  messages: number;
}

export interface ChatSession {
  id: number;
  user_id: number | null;
  username: string;
  status: 'open' | 'closed' | string;
  last_message: string;
  last_message_at: string;
  created_at: string;
  message_count?: number;
}

export interface ChatMessage {
  id: number;
  session_id: number;
  sender: 'user' | 'bot' | 'admin' | string;
  content: string;
  created_at: string;
}

export interface SystemMessage {
  id: number;
  content: string;
  sender: string;
  created_at: string;
}

interface SuccessEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

async function request<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<SuccessEnvelope<T>> {
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('admin_token') : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // 后端非 2xx 仍返回 JSON {success: false}
  const data: SuccessEnvelope<T> = await response
    .json()
    .catch(() => ({ success: false, message: `HTTP ${response.status}` }));
  return data;
}

function unwrap<T>(p: Promise<SuccessEnvelope<T>>): Promise<SuccessEnvelope<T>> {
  return p;
}

// ========== 管理员认证 ==========
export const adminApi = {
  login: (username: string, password: string) =>
    unwrap(
      request<{ token: string }>('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    ),

  getStats: () => unwrap(request<AdminStats>('/admin/stats')),

  getMessages: () => unwrap(request<SystemMessage[]>('/admin/messages')),

  sendMessage: (content: string) =>
    unwrap(
      request<SystemMessage>('/admin/messages', {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),
    ),

  deleteMessage: (id: number) =>
    unwrap(
      request<unknown>(`/admin/messages/${id}`, { method: 'DELETE' }),
    ),

  // 客服会话
  getChatSessions: () => unwrap(request<ChatSession[]>('/admin/chat/sessions')),

  getSessionMessages: (sessionId: number) =>
    unwrap(request<{ session: ChatSession; messages: ChatMessage[] }>(`/admin/chat/sessions/${sessionId}/messages`)),

  replySession: (sessionId: number, content: string) =>
    unwrap(
      request<ChatMessage>(`/admin/chat/sessions/${sessionId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),
    ),

  updateSessionStatus: (sessionId: number, status: 'open' | 'closed') =>
    unwrap(
      request<unknown>(`/admin/chat/sessions/${sessionId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    ),

  deleteSession: (sessionId: number) =>
    unwrap(request<unknown>(`/admin/chat/sessions/${sessionId}`, { method: 'DELETE' })),
};

// ========== 商品管理 ==========
export const productApi = {
  getAllProducts: () => unwrap(request<Product[]>('/products/admin/all')),

  unlistProduct: (id: number) =>
    unwrap(request<unknown>(`/products/${id}/unlist`, { method: 'PATCH' })),

  relistProduct: (id: number) =>
    unwrap(request<unknown>(`/products/${id}/relist`, { method: 'PATCH' })),

  deleteProduct: (id: number) =>
    unwrap(request<unknown>(`/products/${id}`, { method: 'DELETE' })),

  /**
   * 后台上架商品
   * 后端要求从 header 或 body 识别到登录账号，这里通过 body 传入 username
   * 并附带 X-Username 头兜底；userId 传 0，由后端按 username 在 users 表中自查找 / 自建
   */
  createProduct: (data: {
    name: string
    price: number
    category: '代练' | '陪玩'
    description: string
    username: string
    userId?: number
  }) => {
    const headers: Record<string, string> = {
      'X-Username': data.username,
      'X-User-Id': String(data.userId ?? 0),
      'X-Session-Type': 'admin',
    }
    return unwrap(
      request<{ product: Product }>('/products', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: data.name,
          price: data.price,
          category: data.category,
          description: data.description,
          userId: data.userId ?? 0,
          username: data.username,
        }),
      }),
    )
  },
};

// ========== 用户管理（占位，无独立 API） ==========
export const userApi = {
  // 无独立接口，可通过 productApi.getAllProducts() 在前端聚合
};

export default request;
