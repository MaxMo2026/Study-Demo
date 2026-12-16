from fastapi import APIRouter

from app.routers.auth import AuthRouter
from app.routers.project import ProjectRouter
from app.routers.task import TaskRouter

routers = APIRouter()

routers.include_router(AuthRouter)
routers.include_router(ProjectRouter)
routers.include_router(TaskRouter)
