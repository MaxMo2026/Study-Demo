from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db.base import create_tables
from app.routers.api import routers


@asynccontextmanager
async def lifespan(app):
    create_tables()
    yield


app = FastAPI(
    title="Study-Demo",
    version="1.0",
    lifespan=lifespan,
)


app.include_router(routers, prefix="/api")
