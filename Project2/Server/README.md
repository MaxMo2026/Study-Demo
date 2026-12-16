# 项目二 · 协作笔记应用（FastAPI 后端骨架）

> 当前仅包含项目骨架与依赖，**业务代码（模型 / 接口 / JWT / WebSocket / Redis）尚未编写**。
> 技术选型依据《项目与课程详细设计》项目二。

## 技术栈

- FastAPI + Uvicorn
- SQLAlchemy + PyMySQL（MySQL）
- Pydantic v2 + pydantic-settings（配置管理）
- PyJWT（认证）
- Alembic（数据库迁移）
- Redis（热门笔记缓存 + 接口限流）
- WebSocket（实时通知，FastAPI 原生支持）

## 目录结构

```
Server/
├── app/
│   ├── config.py        # 读取 .env，导出 APPCONFIG
│   ├── main.py          # FastAPI 入口 + CORS + /health
│   ├── db/base.py       # Base / Engine / SessionFactory / get_db
│   ├── models/          # 数据模型（待写）
│   ├── schemas/         # Pydantic 校验模型（待写）
│   ├── routers/         # 路由：api.py 聚合器（待写业务路由）
│   ├── utils/           # 工具：JWT、限流等（待写）
│   └── ws/              # WebSocket 端点（待写）
├── alembic/             # 数据库迁移
│   ├── env.py           # 从 app.config 注入数据库地址
│   └── versions/        # 迁移脚本
├── alembic.ini
├── requirements.txt
├── pyproject.toml       # Ruff 配置
├── start.py             # 便捷启动器（默认 8001 端口）
└── .env                 # 数据库 / JWT / Redis 配置（不提交）
```

## 启动

```bash
python start.py          # 127.0.0.1:8001，热重载
# 接口文档：http://localhost:8001/docs
# 健康检查：http://localhost:8001/health
```

默认端口 8001，避免与项目一（8000）冲突。

## 迁移约定

所有表结构变更通过 Alembic，不手改数据库：

```bash
venv\Scripts\alembic.exe revision --autogenerate -m "init"
venv\Scripts\alembic.exe upgrade head
```

新增模型后需在 `alembic/env.py` 顶部 import，让 `Base.metadata` 收集到表。
