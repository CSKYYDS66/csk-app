import { create } from 'zustand';

interface AuthState {
  isLoggedIn: boolean;
  setLogin: (status: boolean) => void;
  logout: () => void;
}

const TOKEN_KEY = 'admin_token';
const USER_KEY = 'admin_user';

// 仅浏览器侧访问 localStorage
const isBrowser = typeof window !== 'undefined';

const readInitialState = (): Pick<AuthState, 'isLoggedIn'> => {
  if (!isBrowser) return { isLoggedIn: false };
  const token = localStorage.getItem(TOKEN_KEY);
  const user = localStorage.getItem(USER_KEY);
  return token && user ? { isLoggedIn: true } : { isLoggedIn: false };
};

export const useAuthStore = create<AuthState>((set) => ({
  ...readInitialState(),
  setLogin: (status) => {
    if (isBrowser) {
      if (status) {
        // 登录态由调用方在调用前设置 token/user
      } else {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    set({ isLoggedIn: status });
  },
  logout: () => {
    if (isBrowser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    set({ isLoggedIn: false });
  },
}));
