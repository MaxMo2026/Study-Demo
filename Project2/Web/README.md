# 项目二 · 协作笔记应用（React 前端骨架）

> 当前仅包含项目骨架与依赖，**业务代码（页面 / 路由 / API 封装 / 状态管理）尚未编写**。
> 技术选型依据《项目与课程详细设计》项目二：React 上手 + 全栈实战。

## 技术栈

- React 18 + Vite 6 + TypeScript 5.7
- Ant Design 6（UI 组件库）
- UnoCSS（原子类，Wind3 预设；样式直接写在 tsx 的 class 中）
- React Router（路由）
- Zustand（状态管理）
- Axios（HTTP，拦截器待写）
- bytemd + @bytemd/plugin-gfm（Markdown 编辑器）

## 目录结构

```
Web/
├── index.html
├── package.json
├── vite.config.ts       # 端口 5174，/api 代理到后端 8001，已挂载 UnoCSS 插件
├── uno.config.ts        # UnoCSS 配置（Wind3 预设）
├── tsconfig.json        # TypeScript 项目引用配置
├── tsconfig.app.json    # 应用代码编译配置
├── tsconfig.node.json   # Vite 配置编译配置
└── src/
    ├── vite-env.d.ts    # Vite 客户端类型声明
    ├── main.tsx         # 入口：挂载 React + BrowserRouter
    ├── App.tsx          # 路由出口（骨架占位页）
    ├── api/request.ts   # Axios 实例骨架（拦截器待写）
    ├── router/          # 路由定义（待写）
    ├── store/index.ts   # Zustand store 骨架
    ├── layouts/         # 布局组件（待写）
    ├── views/           # 业务页面（login.tsx / login2.tsx 登录注册页）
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
