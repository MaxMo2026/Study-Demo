"""Alembic 环境骨架：把 SQLAlchemy metadata 与数据库地址接进来。

后续建表流程：
    1. 在 app/models/ 下定义模型，并在本文件顶部 import（让 metadata 收集到表）
    2. alembic revision --autogenerate -m "init"
    3. alembic upgrade head
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.config import APPCONFIG
from app.models.base import Base  # noqa: F401 —— 所有模型通过 Base.metadata 汇入
import app.models  # noqa: F401 —— 显式导入，确保模型注册进 metadata

config = context.config
# 密码只存在 .env，运行时注入，避免写进 alembic.ini。
# configparser 会把 % 当插值语法（密码 URL 编码如 %40 会触发报错），注入前需转义为 %%
config.set_main_option("sqlalchemy.url", APPCONFIG.DB_CONFIG.replace("%", "%%"))

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """离线模式：只生成 SQL，不连接数据库。"""
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """在线模式：连接数据库执行迁移。"""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
