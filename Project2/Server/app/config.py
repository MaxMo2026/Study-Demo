"""全局配置：读取 .env，导出为字典 APPCONFIG。

用法：from app.config import APPCONFIG
"""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class _Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_FILE), env_file_encoding="utf-8")

    DB_CONFIG: str
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_SECONDS: int = 3600

    # 项目二：Redis 用于热门笔记缓存与接口限流
    REDIS_URL: str = "redis://localhost:6379/0"


@lru_cache
def get_settings():
    return _Settings()


APPCONFIG = get_settings()
