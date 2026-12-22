# 大型 React 应用路由设计 · 典型案例

> 以本仓库的协作笔记应用 `collab-notes-web` 为蓝本，技术栈：React 18 + react-router-dom v6.28 + Zustand 5 + Vite 6 + TypeScript 5.7 + Ant Design 6。
> 本文回答一个问题：当应用从「几个页面」膨胀到「几十个页面 + 权限 + 懒加载 + 动态菜单」时，路由应该怎么设计才不会失控。

---

## 一、场景背景：小路由为什么会烂掉

项目初期只有登录页，`App.tsx` 里随手写几行 `<Route>` 就够了。但当页面增加到笔记列表、编辑器、设置、成员管理、回收站……以下问题会集中爆发：

| 痛点 | 表现 | 根因 |
| --- | --- | --- |
| 路由散落 | 页面组件里到处 `navigate('/xxx')`、`<Link to>` 硬编码路径 | 没有单一数据源 |
| 权限重复 | 每个页面顶部都写一遍 `if (!token) return <Navigate to="/login" />` | 守卫没有下沉到路由层 |
| 首屏变慢 | 打包后单个 JS 好几 MB | 所有页面一次性加载 |
| 菜单不同步 | 加了路由忘了加菜单，或者反过来 | 菜单和路由各写一份 |
| 刷新 404 | 部署后深链接刷新白屏 | 服务端未配置 history 回退 |

**核心结论**：大型应用的路由，不是"把组件挂到 URL 上"，而是**一套声明式配置 + 一个渲染引擎 + 一组横切能力**。

---

## 二、设计目标与原则

1. **配置集中**：一处定义 `routeConfig`，路由、菜单、面包屑、权限全部由它派生。
2. **分层清晰**：外壳层 / 布局层 / 页面层三层，各司其职。
3. **权限内聚**：鉴权在路由守卫中统一处理，页面组件不关心登录态。
4. **按需加载**：每个页面独立 chunk，`Suspense` 兜底。
5. **类型安全**：路由元信息、路径、参数都进 TS 类型，重构有编译器兜底。

---

## 三、目录结构

```
src/
├─ router/
│  ├─ index.tsx          # 路由配置中心（单一数据源）+ renderRoutes
│  ├─ guards.tsx         # 路由守卫（鉴权 / 角色）
│  └─ utils.ts           # 从配置派生菜单、面包屑
├─ layouts/
│  ├─ BlankLayout.tsx    # 无 chrome：登录、404
│  └─ ConsoleLayout.tsx  # 带侧边栏 + 顶栏，<Outlet /> 承载子路由
├─ components/
│  └─ ErrorBoundary.tsx  # 路由级错误边界
├─ views/
│  ├─ login.tsx
│  ├─ noteList.tsx
│  ├─ noteEditor.tsx
│  └─ settings.tsx
├─ store/index.ts        # Zustand：user / token / 权限
└─ App.tsx               # 只负责挂载路由
```

---

## 四、核心实现

### 4.1 路由元信息类型（`router/index.tsx`）

把路径之外的东西（标题、图标、权限、是否隐藏菜单）统一放进 `meta`，这是"配置驱动"的关键。

```tsx
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { RouteObject } from 'react-router-dom'

// 业务路由的元信息
export interface RouteMeta {
  title: string          // 菜单名 / 面包屑名
  icon?: React.ReactNode // 菜单图标
  auth?: boolean         // 是否需要登录
  roles?: string[]       // 允许访问的角色，空表示不限制
  hidden?: boolean       // 是否在菜单中隐藏（如详情页）
}

// 自己的路由描述结构，比 RouteObject 多一层 meta
export interface AppRoute {
  path: string
  element?: LazyExoticComponent<ComponentType>
  meta?: RouteMeta
  children?: AppRoute[]
  index?: boolean
}

// 页面统一懒加载：Vite 会自动按页面拆 chunk
const NoteList = lazy(() => import('@/views/noteList'))
const NoteEditor = lazy(() => import('@/views/noteEditor'))
const Settings = lazy(() => import('@/views/settings'))
const Login = lazy(() => import('@/views/login2'))
```

### 4.2 单一数据源：路由配置表

布局作为父路由，业务页面作为 `children`，用 `<Outlet />` 嵌套。这样侧边栏不会在页面切换时重新挂载。

```tsx
import { Navigate } from 'react-router-dom'
import BlankLayout from '@/layouts/BlankLayout'
import ConsoleLayout from '@/layouts/ConsoleLayout'
import { AuthGuard, RoleGuard } from './guards'

export const routeConfig: AppRoute[] = [
  {
    path: '/login',
    element: BlankLayout,
    meta: { title: '登录', hidden: true },
    children: [{ path: 'index', element: Login, meta: { title: '登录' } }],
  },
  {
    path: '/',
    element: ConsoleLayout,
    meta: { title: '工作台', auth: true },
    children: [
      { path: 'notes', element: NoteList, meta: { title: '笔记列表', icon: <FileTextOutlined /> } },
      {
        path: 'notes/:id',
        element: NoteEditor,
        meta: { title: '编辑笔记', hidden: true }, // 详情页不入菜单
      },
      {
        path: 'settings',
        element: Settings,
        meta: { title: '系统设置', roles: ['admin'] }, // 仅管理员
      },
    ],
  },
  { path: '/', element: () => <Navigate to="/notes" replace />, meta: { title: '根', hidden: true } },
  { path: '*', element: NotFound, meta: { title: '404', hidden: true } },
]
```

### 4.3 路由守卫（`router/guards.tsx`）

守卫是**包装组件**，接收 `children`，把鉴权逻辑从页面里抽离出来。

```tsx
import { Navigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/store'
import type { RouteMeta } from './index'

// 登录态守卫
export function AuthGuard({ children, meta }: { children: React.ReactNode; meta: RouteMeta }) {
  const token = useAppStore((s) => s.token)
  const location = useLocation()

  if (meta.auth && !token) {
    // 记录来源，登录后跳回原页面
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

// 角色守卫
export function RoleGuard({ children, meta }: { children: React.ReactNode; meta: RouteMeta }) {
  const roles = useAppStore((s) => s.roles) ?? []
  if (meta.roles?.length && !meta.roles.some((r) => roles.includes(r))) {
    return <Navigate to="/403" replace />
  }
  return <>{children}</>
}
```

> 关键点：登录守卫用 `state.from` 记住来源页，登录成功后 `navigate(from, { replace: true })`，体验才完整。

### 4.4 配置 → Routes 的渲染引擎

`renderRoutes` 递归把 `AppRoute[]` 转成 `<Route>` 树，并在每层套上守卫。页面组件只需写业务，不用关心权限。

```tsx
import { Route, Routes } from 'react-router-dom'
import { AuthGuard, RoleGuard } from './guards'
import { withSuspense } from '@/components/withSuspense'

function renderRoute(route: AppRoute) {
  const meta = route.meta
  const Page = route.element ? withSuspense(route.element) : undefined
  const guarded = Page && meta
    ? <AuthGuard meta={meta}><RoleGuard meta={meta}><Page /></RoleGuard></AuthGuard>
    : Page

  return (
    <Route
      key={route.path + (route.index ? '-index' : '')}
      path={route.path}
      index={route.index}
      element={guarded}
    >
      {route.children?.map(renderRoute)}
    </Route>
  )
}

export function AppRoutes() {
  return <Routes>{routeConfig.map(renderRoute)}</Routes>
}
```

`withSuspense` 统一兜底加载态，避免每个页面各写一遍：

```tsx
import { Suspense } from 'react'
import { Spin } from 'antd'

export function withSuspense(Comp: LazyExoticComponent<ComponentType>) {
  return function Wrapped() {
    return (
      <Suspense fallback={<div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}><Spin size="large" /></div>}>
        <Comp />
      </Suspense>
    )
  }
}
```

### 4.5 布局层：`Outlet` 承载子路由

`ConsoleLayout` 只渲染一次，子页面通过 `<Outlet />` 注入。侧边栏、顶栏不会因页面切换而重建。

```tsx
import { Outlet } from 'react-router-dom'
import { Menu } from 'antd'
import { buildMenu } from '@/router/utils'

export default function ConsoleLayout() {
  const menuItems = buildMenu(routeConfig) // 菜单由路由配置派生
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside><Menu items={menuItems} mode="inline" /></aside>
      <main style={{ flex: 1, padding: 24 }}>
        <Outlet />   {/* 子路由在这里渲染 */}
      </main>
    </div>
  )
}
```

### 4.6 从配置派生菜单（`router/utils.ts`）

菜单不再是独立维护的数据，而是路由表的投影——加路由即加菜单，`hidden` 控制显隐。

```tsx
import type { MenuProps } from 'antd'
import type { AppRoute } from './index'

export function buildMenu(routes: AppRoute[]): MenuProps['items'] {
  return routes
    .filter((r) => r.meta && !r.meta.hidden && r.children?.length)
    .map((r) => ({
      key: r.path,
      icon: r.meta?.icon,
      label: r.meta?.title,
      children: r.children
        .filter((c) => c.meta && !c.meta.hidden)
        .map((c) => ({ key: `/${r.path}/${c.path}`, label: c.meta!.title })),
    }))
}
```

### 4.7 错误边界：单个页面崩溃不拖垮全局

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Result, Button } from 'antd'

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  componentDidCatch(err: Error, info: ErrorInfo) {
    // 上报监控：reportError(err, info)
  }
  render() {
    if (this.state.hasError) {
      return <Result status="500" title="页面出错了"
        extra={<Button onClick={() => location.reload()}>刷新</Button>} />
    }
    return this.props.children
  }
}
```

### 4.8 挂载到应用（`App.tsx`）

App 只做一件事：把路由挂到错误边界里。`main.tsx` 的 `BrowserRouter` 保持不变。

```tsx
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppRoutes } from '@/router'

export default function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  )
}
```

---

## 五、关键流程：一次带权限的导航

理解守卫、懒加载、布局三者如何协作，是掌握这套设计的关键：URL 变化后先匹配路由表，AuthGuard 校验登录态，RoleGuard 校验角色，都通过才触发懒加载，最后由 ConsoleLayout 的 `<Outlet />` 渲染目标页面。任一步失败都会被 `<Navigate replace>` 拦截，且用 `replace` 避免回退死循环。

---

## 六、进阶话题

### 6.1 路由传参的三种方式

| 方式 | 场景 | 读取 | 优点 | 注意 |
| --- | --- | --- | --- | --- |
| 动态路径参数 | 资源详情 `/notes/:id` | `useParams()` | URL 语义化、可分享 | id 是字符串，注意类型校验 |
| query 参数 | 筛选、分页 `?status=done` | `useSearchParams()` | 不污染路径、可回退 | 复杂对象需序列化 |
| state | 登录回跳、跨页传对象 | `useLocation().state` | 不出现在 URL | 刷新会丢失，不能当持久化 |

### 6.2 面包屑由路由派生

用 `useMatches()`（v6.4+）拿到当前匹配的路由链，从每条 `handle.meta.title` 生成面包屑，同样不需要维护第二份数据。

### 6.3 页面缓存（KeepAlive）

切回列表页希望保留滚动位置和筛选条件时，可用 `react-activation` 的 `<AliveScope>` 包裹 `<Outlet />`，或在状态层（Zustand）持久化筛选条件——后者更可控，推荐优先。

### 6.4 微前端 / 子应用路由

当应用拆成多个子应用时，主应用用 `basename` 隔离：`createBrowserRouter(routes, { basename: '/app-a' })`，子应用只感知自己的路径。

### 6.5 v6 → v7 迁移提示

v7 把 `react-router` 与 `react-router-dom` 合并，推荐迁移到 `createBrowserRouter` + `RouterProvider` 的数据路由模式，可获得 `loader` / `action` 的数据预取能力。本文的 `Routes` 写法在 v7 仍可用，可渐进迁移。

---

## 七、最佳实践清单

- [x] 路由集中在 `routeConfig`，禁止在组件里硬编码路径字符串（用常量或 `generatePath`）
- [x] 权限判断下沉到守卫，页面组件只写业务
- [x] 每个页面 `lazy` 加载，`Suspense` 统一兜底
- [x] 布局用 `Outlet`，避免切换页面时重建公共 UI
- [x] 菜单、面包屑从路由表派生，消灭"两份数据"
- [x] 导航拦截用 `replace`，防止回退死循环
- [x] 路由级 `ErrorBoundary`，单页崩溃不影响全局
- [x] 元信息进 TS 类型，重构有编译器兜底

---

## 八、常见坑

1. **深链接刷新 404**：`BrowserRouter` 需要服务端把未知路径回退到 `index.html`（Nginx `try_files $uri /index.html`，Vite preview 已默认处理）。
2. **守卫里死循环**：`Navigate` 不加 `replace`，用户点回退时反复触发拦截。
3. **懒加载闪烁**：`Suspense fallback` 太简单导致白屏；用与页面骨架一致的 loading。
4. **`<Outlet />` 丢失**：布局组件忘记放 `Outlet`，子路由匹配成功却什么都不显示。
5. **相对路径拼错**：子路由 `path` 前多写了 `/` 会变成绝对路径，脱离父布局；嵌套路由子项不要以 `/` 开头。
6. **权限闪烁**：token 从异步接口恢复时首帧判为未登录跳登录页；应用启动先 await 恢复会话再渲染路由。

---

## 九、小结

大型 React 路由设计的本质，是把"页面到 URL 的映射"升级为**一套可派生、可守卫、可按需加载的声明式系统**。本文案例的四个支点——单一配置源、三层结构、路由守卫、懒加载 + 错误边界——可以平移到任何中后台/协作类应用。后续若要引入数据预取或微前端，在这套骨架上增量演进即可，无需推倒重来。