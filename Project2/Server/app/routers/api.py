from fastapi import APIRouter

from app.routers import favorite_router, note_router, user_router

routers = APIRouter()
routers.include_router(favorite_router)
routers.include_router(note_router)
routers.include_router(user_router)
