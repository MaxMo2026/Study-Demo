# 项目二 · 协作笔记应用（React 前端骨架）

> 当前仅包含项目骨架与依赖，**业务代码（页面 / 路由 / API 封装 / 状态管理）尚未编写**。
> 技术选型依据《项目与课程详细设计》项目二：React 上手 + 全栈实战。

## 技术栈

- React 18 + Vite 6
- React Router（路由）
- Zustand（状态管理）
- Axios（HTTP，拦截器待写）
- bytemd + @bytemd/plugin-gfm（Markdown 编辑器）

## 目录结构

```
Web/
├── index.html
├── package.json
├── vite.config.js       # 端口 5174，/api 代理到后端 8001
└── src/
    ├── main.jsx         # 入口：挂载 React + BrowserRouter
    ├── App.jsx          # 路由出口（骨架占位页）
    ├── api/request.js   # Axios 实例骨架（拦截器待写）
    ├── router/          # 路由定义（待写）
    ├── store/index.js   # Zustand store 骨架
    ├── layouts/         # 布局组件（待写）
    ├── views/           # 业务页面（待写）
    ├── components/      # 通用组件（待写）
    └── styles/index.css # 全局样式
```

## 启动

```bash
npm install
npm run dev       # http://localhost:5174
npm run build     # 生产构建
```

前端 dev 端口 5174，避免与项目一（5173）冲突。需同时启动后端（8001）才能联调 `/api`。
