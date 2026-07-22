import { create } from 'zustand';

/**
 * 普通用户类型（与 AuthState.user 内部一致，密码不外露）
 */
export interface LocalUser {
  id: number;
  username: string;
  password?: string;
  createdAt?: string;
}

/**
 * 商品项（嵌入式后台列表用）
 */
export interface ProductItem {
  id: number;
  title: string;
  desc: string;
  userId: number;
  userName: string;
  status: 'on' | 'off';
}

/**
 * 客服留言
 */
export interface ChatMsg {
  id: number;
  userId: number;
  username: string;
  content: string;
  time: string;
}

/**
 * 管理员双层密钥配置（localStorage 持久化）
 * - firstUser / firstPwd 为外层「伪装成普通登录」的入口
 * - secondUser / secondPwd 为进入后台的最终凭证
 */
export interface AdminConfig {
  firstUser: string;
  firstPwd: string;
  secondUser: string;
  secondPwd: string;
}

/**
 * 默认管理员双层密钥
 * 硬编码默认值为前端兜底，使用者可在「管理员密码设置」处修改
 */
export const DEFAULT_ADMIN_CFG: AdminConfig = {
  firstUser: 'csk159357',
  firstPwd: 'ab258369',
  secondUser: 'csk357159',
  secondPwd: 'ab369258',
};

export interface LoginResult {
  success: boolean;
  message: string;
  needSecondAdminCheck?: boolean;
  needAdmin2Check?: boolean;
}

export interface AuthState {
  // 登录状态
  isLoggedIn: boolean;
  user: LocalUser | null;
  isAdmin: boolean;

  // 登录注册相关
  login: (username: string, password: string) => Promise<LoginResult>;
  register: (username: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  adminLogout: () => void;
  secondAdminVerify: (username: string, password: string) => Promise<LoginResult>;

  // 用户管理（管理员）
  getUserList: () => LocalUser[];
  deleteUser: (userId: number) => void;

  // 商品管理
  getProductList: () => ProductItem[];
  addProduct: (item: ProductItem) => void;
  delProduct: (pid: number) => void;
  changeProductStatus: (pid: number, status: 'on' | 'off') => void;

  // 留言管理
  getMsgList: () => ChatMsg[];
  addMsg: (msg: ChatMsg) => void;
  delMsg: (mid: number) => void;

  // 管理员密码设置
  getAdminConfig: () => AdminConfig;
  updateAdminConfig: (cfg: AdminConfig) => void;
}

// 仅在浏览器侧访问 localStorage，避免 SSR 报错
const isBrowser = typeof window !== 'undefined';

const CURRENT_USER_KEY = 'currentUser';
// 持久化登录态：sessionType 区分普通用户 / 管理员，刷新页面后能完整恢复
const SESSION_KEY = 'sessionType';

const readUserList = (): LocalUser[] => {
  if (!isBrowser) return [];
  try {
    return JSON.parse(localStorage.getItem('userList') || '[]');
  } catch {
    return [];
  }
};

const persistCurrentUser = (u: { id: number; username: string }): void => {
  if (!isBrowser) return;
  try {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(u));
  } catch {
    // 忽略存储失败
  }
};

const readCurrentUser = (): { id: number; username: string } | null => {
  if (!isBrowser) return null;
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.username === 'string' && typeof parsed.id === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const clearCurrentUser = (): void => {
  if (!isBrowser) return;
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(SESSION_KEY);
};

const persistSessionType = (type: 'user' | 'admin'): void => {
  if (!isBrowser) return;
  try {
    localStorage.setItem(SESSION_KEY, type);
  } catch {
    // 忽略存储失败
  }
};

const readSessionType = (): 'user' | 'admin' | null => {
  if (!isBrowser) return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === 'admin' || raw === 'user') return raw;
    return null;
  } catch {
    return null;
  }
};

const readAdminConfig = (): AdminConfig => {
  if (!isBrowser) return DEFAULT_ADMIN_CFG;
  try {
    const raw = localStorage.getItem('adminConfig');
    return raw ? JSON.parse(raw) : DEFAULT_ADMIN_CFG;
  } catch {
    return DEFAULT_ADMIN_CFG;
  }
};

const storeCreator = create<AuthState>((set, get) => ({
  isLoggedIn: false,
  user: null,
  isAdmin: false,

  // ============ 前台登录 ============
  login: async (username, password) => {
    await new Promise((r) => setTimeout(r, 400));
    if (!isBrowser) return { success: false, message: '页面加载异常' };

    // 命中第一层管理员密钥：进入后台前需要二次验证
    const cfg = readAdminConfig();
    if (username === cfg.firstUser && password === cfg.firstPwd) {
      return {
        success: true,
        message: '第一层验证通过，请输入二级管理员账号密码',
        needSecondAdminCheck: true,
      };
    }

    // 命中后台2第一层账号：跳转到后台2第二层登录
    if (username === 'csk147258' && password === 'ab159357') {
      localStorage.setItem('admin2Layer1Pass', '1');
      return {
        success: true,
        message: '后台2第一层验证通过',
        needAdmin2Check: true,
      };
    }

    // 普通用户校验：本地缓存中查找匹配
    const userList = readUserList();
    const target = userList.find((u) => u.username === username && u.password === password);
    if (!target) {
      return { success: false, message: '账号或密码错误，请先注册' };
    }

    localStorage.setItem('userToken', 'front-token');
    localStorage.setItem('userName', username);
    persistCurrentUser({ id: target.id, username: target.username });
    persistSessionType('user');
    set({
      isLoggedIn: true,
      isAdmin: false,
      user: { id: target.id, username: target.username },
    });
    return { success: true, message: '登录成功' };
  },

  // ============ 二次管理员校验 ============
  secondAdminVerify: async (username, password) => {
    await new Promise((r) => setTimeout(r, 300));
    const cfg = readAdminConfig();
    if (username === cfg.secondUser && password === cfg.secondPwd) {
      if (isBrowser) {
        localStorage.setItem('userToken', 'admin-token');
        localStorage.setItem('userName', cfg.secondUser);
      }
      persistCurrentUser({ id: 999999, username: cfg.secondUser });
      persistSessionType('admin');
      set({
        isLoggedIn: true,
        isAdmin: true,
        user: { id: 999999, username: cfg.secondUser },
      });
      return { success: true, message: '管理员验证完成，进入后台管理页面' };
    }
    return { success: false, message: '二级账号密码错误，请重新输入' };
  },

  // ============ 前台注册 ============
  register: async (username, password) => {
    await new Promise((r) => setTimeout(r, 400));
    if (!isBrowser) return { success: false, message: '页面加载异常' };
    const userList = readUserList();
    if (userList.some((u) => u.username === username)) {
      return { success: false, message: '该账号已被注册' };
    }
    const newUser: LocalUser = {
      id: Date.now(),
      username,
      password,
      createdAt: new Date().toISOString(),
    };
    userList.push(newUser);
    localStorage.setItem('userList', JSON.stringify(userList));
    localStorage.setItem('userToken', 'front-token');
    localStorage.setItem('userName', username);
    persistCurrentUser({ id: newUser.id, username: newUser.username });
    persistSessionType('user');
    set({
      isLoggedIn: true,
      isAdmin: false,
      user: { id: newUser.id, username: newUser.username },
    });
    return { success: true, message: '注册成功' };
  },

  // ============ 普通用户退出 ============
  logout: () => {
    if (isBrowser) {
      localStorage.removeItem('userToken');
      // 仅当不是管理员时移除 userName（管理员保持登录态独立管理）
      const cfg = readAdminConfig();
      const savedName = localStorage.getItem('userName');
      if (savedName !== cfg.secondUser) {
        localStorage.removeItem('userName');
      }
      clearCurrentUser();
    }
    set({ isLoggedIn: false, user: null });
  },

  // ============ 管理员退出 ============
  adminLogout: () => {
    if (isBrowser) {
      localStorage.removeItem('userToken');
      localStorage.removeItem('userName');
      clearCurrentUser();
    }
    set({ isLoggedIn: false, user: null, isAdmin: false });
  },

  // ============ 用户管理（嵌入式后台） ============
  getUserList: () => readUserList(),
  deleteUser: (userId) => {
    if (!isBrowser) return;
    const list = readUserList().filter((u) => u.id !== userId);
    localStorage.setItem('userList', JSON.stringify(list));
  },

  // ============ 商品管理（嵌入式后台，仍可借助本地缓存扩展） ============
  getProductList: () => {
    if (!isBrowser) return [];
    try {
      return JSON.parse(localStorage.getItem('productList') || '[]');
    } catch {
      return [];
    }
  },
  addProduct: (item) => {
    if (!isBrowser) return;
    const list = get().getProductList();
    list.push(item);
    localStorage.setItem('productList', JSON.stringify(list));
  },
  delProduct: (pid) => {
    if (!isBrowser) return;
    const list = get()
      .getProductList()
      .filter((i) => i.id !== pid);
    localStorage.setItem('productList', JSON.stringify(list));
  },
  changeProductStatus: (pid, status) => {
    if (!isBrowser) return;
    const list = get()
      .getProductList()
      .map((i) => (i.id === pid ? { ...i, status } : i));
    localStorage.setItem('productList', JSON.stringify(list));
  },

  // ============ 留言管理 ============
  getMsgList: () => {
    if (!isBrowser) return [];
    try {
      return JSON.parse(localStorage.getItem('chatMsgList') || '[]');
    } catch {
      return [];
    }
  },
  addMsg: (msg) => {
    if (!isBrowser) return;
    const list = get().getMsgList();
    list.push(msg);
    localStorage.setItem('chatMsgList', JSON.stringify(list));
  },
  delMsg: (mid) => {
    if (!isBrowser) return;
    const list = get()
      .getMsgList()
      .filter((i) => i.id !== mid);
    localStorage.setItem('chatMsgList', JSON.stringify(list));
  },

  // ============ 管理员密码配置 ============
  getAdminConfig: () => readAdminConfig(),
  updateAdminConfig: (cfg) => {
    if (!isBrowser) return;
    localStorage.setItem('adminConfig', JSON.stringify(cfg));
  },
}));

/**
 * 应用启动时同步一次 localStorage 中的登录态到 store
 * 避免在模块顶层副作用中调用 zustand 的 setState
 */
export const useAuthStore = storeCreator;
export const useAdminStore = storeCreator;

/**
 * 在浏览器侧执行一次性 hydration
 * 暴露为函数，避免在模块顶层副作用中副作用不可控
 */
export function hydrateAuthFromStorage() {
  if (!isBrowser) return;
  const token = localStorage.getItem('userToken');
  const name = localStorage.getItem('userName');
  const sessionType = readSessionType(); // 'user' | 'admin' | null
  // 优先用 currentUser 还原 user 对象；缺失时再从 userList 兜底
  const currentUser = readCurrentUser();

  if (token && name) {
    const cfg = readAdminConfig();

    // 优先级 1：明确标记为管理员 → 直接恢复 admin 状态（最可靠）
    if (sessionType === 'admin') {
      storeCreator.setState({
        isLoggedIn: true,
        isAdmin: true,
        user: currentUser?.username === name
          ? currentUser
          : { id: 999999, username: name },
      });
      // 兜底写一次 sessionType
      persistSessionType('admin');
      return;
    }

    // 优先级 2：name 与二级管理员用户名一致（兜底识别）→ 视为 admin
    if (name === cfg.secondUser) {
      storeCreator.setState({
        isLoggedIn: true,
        isAdmin: true,
        user: { id: 999999, username: name },
      });
      persistSessionType('admin');
      return;
    }

    // 优先级 3：currentUser 命中
    if (currentUser && currentUser.username === name) {
      storeCreator.setState({
        isLoggedIn: true,
        isAdmin: false,
        user: currentUser,
      });
      persistSessionType('user');
      return;
    }

    // 优先级 4：从 userList 找
    const list = readUserList();
    const findUser = list.find((i) => i.username === name);
    if (findUser) {
      storeCreator.setState({
        isLoggedIn: true,
        isAdmin: false,
        user: { id: findUser.id, username: findUser.username },
      });
      persistCurrentUser({ id: findUser.id, username: findUser.username });
      persistSessionType('user');
      return;
    }
  }
  if (!localStorage.getItem('adminConfig')) {
    localStorage.setItem('adminConfig', JSON.stringify(DEFAULT_ADMIN_CFG));
  }
}
