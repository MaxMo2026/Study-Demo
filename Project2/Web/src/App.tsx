import { Routes, Route } from 'react-router-dom'

// 骨架入口：业务页面（登录、笔记列表、编辑器等）后续在 src/views/ 下实现并注册路由。
export default function App() {
  return (
    <Routes>
      <Route
        path="*"
        element={
          <div style={{ padding: 32 }}>
            <h1>协作笔记应用 · 前端骨架已就绪</h1>
            <p>请在 src/views/ 下编写业务页面，并在 src/router/ 中注册路由。</p>
          </div>
        }
      />
    </Routes>
  )
}
