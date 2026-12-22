"""路由汇总：新路由在本模块导入注册后，api.py 会统一挂载。

注意：带路径参数的路由（如 note 的 /{id}）必须声明在
具体路径路由（如 /favorites）之后，避免被通配路由拦截。
"""

from app.routers.favorite import router as favorite_router
from app.routers.note import router as note_router
from app.routers.user import router as user_router

__all__ = ["favorite_router", "note_router", "user_router"]
