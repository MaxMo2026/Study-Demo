import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { useAppStore } from '@/store'

/**
 * 登录守卫：未登录时跳转 /login，并记住来源路径。
 * 登录成功后 navigate(state.from) 可回到原页面。
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const token = useAppStore((s) => s.token)
  const location = useLocation()

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}
