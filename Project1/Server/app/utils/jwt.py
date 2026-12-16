import datetime as DT
from datetime import datetime, timedelta

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import APPCONFIG
from app.db.base import get_db
from app.models.users import User


def create_token(userinfo: User):
    payload = {
        "sub": str(userinfo.id),
        "exp": datetime.now(DT.UTC) + timedelta(seconds=APPCONFIG.JWT_EXPIRE_SECONDS),
    }
    return jwt.encode(payload=payload, key=APPCONFIG.JWT_SECRET, algorithm=APPCONFIG.JWT_ALGORITHM)


bearer = HTTPBearer()


def get_user(
    cred: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(get_db)
) -> User:
    try:
        token_info = jwt.decode(
            cred.credentials,
            key=APPCONFIG.JWT_SECRET,
            algorithms=[APPCONFIG.JWT_ALGORITHM],
        )
        user_id = int(token_info["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError) as exc:
        # PyJWT 的异常都继承自 InvalidTokenError -> Exception，不是 ValueError
        raise HTTPException(status_code=401, detail="Token无效或已过期") from exc

    user = db.scalar(select(User).where(User.id == user_id))

    if user is None:
        raise HTTPException(status_code=401, detail="用户不存在，请联系管理员")
    return user
