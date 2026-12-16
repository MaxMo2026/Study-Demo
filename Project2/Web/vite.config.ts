import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import UnoCSS from 'unocss/vite'

// 后端 FastAPI 默认跑在 8001 端口（见 Server/start.py）。
// 开发环境把 /api 代理过去，前端只请求相对路径 /api/...，无需后端额外开 CORS。
// 前端 dev 端口用 5174，避免与项目一（5173）冲突。
export default defineConfig({
  plugins: [react(), UnoCSS()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: true,
      },
    },
  },
})
