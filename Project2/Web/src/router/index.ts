import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import { DeleteOutlined, FileTextOutlined, StarOutlined } from '@ant-design/icons'

/**
 * 路由配置中心（单一数据源）。
 * 路由、侧边菜单、面包屑均由 routeConfig 派生，加路由即加菜单。
 */
export interface RouteMeta {
  /** 页面标题：菜单名 / 面包屑名 */
  title: string
  /** 菜单图标（组件引用，在 layouts 中渲染为 ReactNode） */
  icon?: ComponentType<any>
  /** 是否需要登录（父路由设置后，子路由经由 Outlet 一并受保护） */
  auth?: boolean
  /** 是否在侧边菜单中隐藏（如编辑器详情页） */
  hidden?: boolean
}

export interface AppRoute {
  path: string
  element?: LazyExoticComponent<ComponentType<any>>
  meta?: RouteMeta
  /** 进入该路由时重定向到目标路径（渲染层转为 <Navigate replace>） */
  redirect?: string
  children?: AppRoute[]
}

// 页面统一懒加载，Vite 会自动按页面拆 chunk
const Login = lazy(() => import('@/views/login'))
const NoteList = lazy(() => import('@/views/noteList'))
const NoteEditor = lazy(() => import('@/views/noteEditor'))
const Favorite = lazy(() => import('@/views/favorite'))
const RecycleBin = lazy(() => import('@/views/recycleBin'))
const NotFound = lazy(() => import('@/views/404'))
const WorkbenchLayout = lazy(() => import('@/layouts/index'))

export const routeConfig: AppRoute[] = [
  {
    path: '/login',
    element: Login,
    meta: { title: '登录', hidden: true },
  },
  {
    path: '/',
    element: WorkbenchLayout,
    meta: { title: '工作台', auth: true },
    // redirect: '/noteList',
    children: [
      { path: 'noteList', element: NoteList, meta: { title: '笔记列表', icon: FileTextOutlined } },
      { path: 'noteEditor', element: NoteEditor, meta: { title: '编辑器', hidden: true } },
      { path: 'favorite', element: Favorite, meta: { title: '收藏', icon: StarOutlined } },
      { path: 'recycleBin', element: RecycleBin, meta: { title: '回收站', icon: DeleteOutlined } },
    ],
  },
  {
    path: '*',
    element: NotFound,
    meta: { title: '404', hidden: true },
  },
]

/** 拼接父子路径为完整路径（子路径以 / 开头时按绝对路径处理） */
export function resolvePath(parentPath: string, childPath: string): string {
  if (childPath.startsWith('/')) return childPath
  const parent = parentPath === '/' ? '' : parentPath
  return `${parent}/${childPath}`
}

/** 侧边菜单项（icon 为组件引用，由 layouts 转成 ReactNode） */
export interface MenuItemConfig {
  key: string
  label: string
  icon?: ComponentType<any>
}

/** 从路由配置派生侧边菜单：加路由即加菜单，meta.hidden 控制显隐 */
export function buildMenuItems(routes: AppRoute[]): MenuItemConfig[] {
  const workbench = routes.find((r) => r.path === '/')
  if (!workbench?.children) return []
  return workbench.children
    .filter((c) => c.meta && !c.meta.hidden)
    .map((c) => ({
      key: resolvePath(workbench.path, c.path),
      label: c.meta!.title,
      icon: c.meta?.icon,
    }))
}

/** 根据当前路径找到页面标题（面包屑用） */
export function findRouteTitle(pathname: string): string | undefined {
  const workbench = routeConfig.find((r) => r.path === '/')
  if (pathname === '/' || !workbench?.children) return workbench?.meta?.title
  const child = workbench.children.find(
    (c) => resolvePath(workbench.path, c.path) === pathname,
  )
  return child?.meta?.title ?? workbench.meta?.title
}
