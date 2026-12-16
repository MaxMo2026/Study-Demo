from fastapi import APIRouter

# 所有业务路由统一挂到这个聚合器上，再由 main.py 加 /api 前缀引入。
routers = APIRouter(tags=["api"])
