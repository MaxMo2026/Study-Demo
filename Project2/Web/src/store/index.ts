import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 登录用户信息（与 /auth/login 返回结构对应，见 types/login.ts）
export interface UserInfo {
  id: number
  userName: string
}

interface AppState {
  /** 登录令牌，非空视为已登录（AuthGuard 依赖此字段） */
  token: string
  user: UserInfo | null
  setAuth: (token: string, user: UserInfo) => void
  clearAuth: () => void
}

// persist 中间件把 token/user 同步到 localStorage（key: collab-notes-auth），
// 刷新页面后登录态不丢，路由守卫才能可靠工作。
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      token: '',
      user: null,
      setAuth: (token, user) => set({ token, user }),
      clearAuth: () => set({ token: '', user: null }),
    }),
    { name: 'collab-notes-auth' },
  ),
)
