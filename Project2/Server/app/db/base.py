from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import APPCONFIG
from app.models.base import Base


def create_db_engine():
    return create_engine(APPCONFIG.DB_CONFIG)


DatabaseEngine = create_db_engine()

SessionFactory = sessionmaker(bind=DatabaseEngine)


def get_db():
    with SessionFactory() as db:
        yield db


def create_tables():
    """仅供快速建表；正式迁移请用 Alembic（见 alembic/ 目录）。"""
    Base.metadata.create_all(bind=DatabaseEngine)
