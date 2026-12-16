from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.api import routers

app = FastAPI(
    title="协作笔记应用 API",
    version="0.1.0",
    description="项目二：React + FastAPI 协作笔记应用（骨架）",
)

# 开发阶段允许 Vite 前端（默认 5174）跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(routers, prefix="/api")


@app.get("/health", tags=["system"])
def health():
    """健康检查：确认服务存活，无需鉴权。"""
    return {"status": "ok"}
