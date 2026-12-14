from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import APPCONFIG


class Base(DeclarativeBase):
    """所有表模型的父类，统一收集metadata"""

    pass


def create_db_engine():
    db_config = APPCONFIG.DB_CONFIG
    return create_engine(db_config)


DatabaseEngine = create_db_engine()

SessionFactory = sessionmaker(bind=DatabaseEngine)


def get_db():
    with SessionFactory() as db:
        yield db


def create_tables():
    Base.metadata.create_all(bind=DatabaseEngine)
