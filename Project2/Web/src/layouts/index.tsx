import { Suspense, useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Breadcrumb, Button, Layout, Menu, Space, Spin, theme, Typography } from 'antd'
import { LogoutOutlined } from '@ant-design/icons'

import { buildMenuItems, findRouteTitle, routeConfig, type MenuItemConfig } from '@/router'
import { useAppStore } from '@/store'

const { Header, Content, Footer, Sider } = Layout

const App: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const userName = useAppStore((s) => s.user?.userName)
  const clearAuth = useAppStore((s) => s.clearAuth)
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken()

  // 菜单由路由配置派生；meta.icon 是组件引用，这里转成 antd 需要的 ReactNode
  const menuItems = useMemo(
    () =>
      buildMenuItems(routeConfig).map((item: MenuItemConfig) => {
        const Icon = item.icon
        return { key: item.key, label: item.label, icon: Icon ? <Icon /> : undefined }
      }),
    [],
  )

  // 面包屑同样由路由配置派生
  const breadcrumbItems = useMemo(() => {
    const title = findRouteTitle(pathname)
    return title && title !== '工作台'
      ? [{ title: '工作台' }, { title }]
      : [{ title: '工作台' }]
  }, [pathname])

  const onLogout = () => {
    clearAuth()
    navigate('/login', { replace: true })
  }

  const currentYear = new Date().getFullYear()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div
          style={{
            height: 32,
            margin: 16,
            color: '#fff',
            textAlign: 'center',
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          协作笔记
        </div>
        <Menu
          theme="dark"
          mode="inline"
          items={menuItems}
          selectedKeys={[pathname]}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: '0 16px',
            background: colorBgContainer,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography.Text strong>协作笔记应用</Typography.Text>
          <Space>
            <Typography.Text type="secondary">{userName ?? '未登录'}</Typography.Text>
            <Button icon={<LogoutOutlined />} size="small" onClick={onLogout}>
              退出
            </Button>
          </Space>
        </Header>
        <Content style={{ margin: '0 16px' }}>
          <Breadcrumb style={{ margin: '16px 0' }} items={breadcrumbItems} />
          {/* 内层 Suspense：切换子页面时只让内容区转圈，侧边栏和顶栏保持挂载 */}
          <Suspense
            fallback={
              <div style={{ padding: 64, textAlign: 'center' }}>
                <Spin />
              </div>
            }
          >
            <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG }}>
              <Outlet />
            </div>
          </Suspense>
        </Content>
        <Footer style={{ textAlign: 'center' }}>协作笔记应用 ©{currentYear}</Footer>
      </Layout>
    </Layout>
  )
}

export default App
