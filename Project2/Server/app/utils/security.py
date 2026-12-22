"""安全工具：密码哈希（bcrypt）+ JWT 签发/校验 + 登录态依赖。"""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import APPCONFIG

# 前端以 Authorization: Bearer <token> 携带；auto_error=False 以便自定义 401 信息
_bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain: str) -> str:
    """bcrypt 哈希，自动带盐，结果可直接入库。"""
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """校验明文密码与库中哈希是否匹配；哈希损坏时视为不匹配而非抛错。"""
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user_id: int, name: str) -> str:
    """签发 JWT：sub 存用户 id，exp 按 .env 的过期秒数计算。"""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "name": name,
        "iat": now,
        "exp": now + timedelta(seconds=APPCONFIG.JWT_EXPIRE_SECONDS),
    }
    return jwt.encode(payload, APPCONFIG.JWT_SECRET, algorithm=APPCONFIG.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    """解码并校验 JWT，失败统一 401。"""
    try:
        return jwt.decode(token, APPCONFIG.JWT_SECRET, algorithms=[APPCONFIG.JWT_ALGORITHM])
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="token 无效或已过期",
        ) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict:
    """受保护接口的依赖：解析 Bearer token，返回 JWT payload。"""
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未登录或未携带 token",
        )
    return decode_access_token(credentials.credentials)
