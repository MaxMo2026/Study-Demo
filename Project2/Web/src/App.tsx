import { Navigate, Route, Routes } from 'react-router-dom'

import Login from './views/login2'

// 路由入口：当前仅登录页可用，后续在此注册笔记列表、编辑器等页面。
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <div style={{ padding: 32 }}>
            <h1>协作笔记应用 · 前端骨架已就绪</h1>
            <p>登录页已实现，请访问 <a href="/login">/login</a>。笔记功能待后续开发。</p>
          </div>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
