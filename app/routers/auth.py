from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.users import User
from app.schemas.user import LoginReq, RegisterReq, UserOut
from app.utils.jwt import create_token


AuthRouter = APIRouter(prefix="/auth", tags=["auth"])


@AuthRouter.post("/register", response_model=UserOut)
def register(userinfo: RegisterReq, db: Session = Depends(get_db)):
    """注册用户"""
    existing = db.scalar(select(User).where(User.userName == userinfo.userName))

    if existing is not None:
        raise HTTPException(status_code=400, detail="该用户名已被注册")

    row = User(**userinfo.model_dump())

    db.add(row)
    db.commit()
    db.refresh(row)

    return row


@AuthRouter.post("/login")
def login(userinfo: LoginReq, db: Session = Depends(get_db)):
    """用户登录"""

    row = db.scalar(
        select(User).where(
            User.userName == userinfo.userName, User.password == userinfo.password
        )
    )

    if row is None:
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    token = create_token(row)

    return {**UserOut.model_validate(row).model_dump(), "token": token}
