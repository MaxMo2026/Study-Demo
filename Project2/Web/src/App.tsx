import { Component, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Spin } from 'antd'

import { routeConfig, type AppRoute } from '@/router'
import { AuthGuard } from '@/router/guards'

/** 路由级错误边界：单个页面崩溃不拖垮全局 */
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    // 后续可在此接入监控上报
    console.error('页面渲染异常：', error)
  }

  render() {
    if (this.state.hasError) {
      return <div style={{ padding: 48, textAlign: 'center' }}>页面出错了，请刷新重试</div>
    }
    return this.props.children
  }
}

/** 递归把 routeConfig 渲染为 <Route> 树，父路由按 meta.auth 套登录守卫 */
function renderRoute(route: AppRoute): ReactNode {
  const { meta, redirect } = route

  let element: ReactNode
  if (redirect) {
    element = <Navigate to={redirect} replace />
  } else {
    const Page = route.element
    element = Page ? <Page /> : undefined
    if (element && meta?.auth) {
      element = <AuthGuard>{element}</AuthGuard>
    }
  }

  return (
    <Route key={route.path} path={route.path} element={element}>
      {route.children?.map(renderRoute)}
    </Route>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      {/* 外层 Suspense：兜底布局 chunk 的首次加载 */}
      <Suspense
        fallback={
          <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
            <Spin size="large" />
          </div>
        }
      >
        <Routes>{routeConfig.map(renderRoute)}</Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
