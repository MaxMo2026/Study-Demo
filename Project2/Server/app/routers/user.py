from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.user import User
from app.schemas.user import LoginIn, LoginOut, RegisterIn, RegisterOut
from app.utils.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=RegisterOut)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if payload.password != payload.confirm_pwd:
        raise HTTPException(status_code=400, detail="两次输入的密码不一致")

    exists = db.scalar(select(User).where(User.name == payload.userName))
    if exists:
        raise HTTPException(status_code=400, detail="用户名已被注册")

    user = User(name=payload.userName, password=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return RegisterOut(id=user.id, userName=user.name)


@router.post("/login", response_model=LoginOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.name == payload.userName))
    # 用户不存在与密码错误返回同一句提示，避免暴露"该用户名已注册"
    if user is None or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=400, detail="用户名或密码错误")

    token = create_access_token(user.id, user.name)
    return LoginOut(id=user.id, userName=user.name, token=token)


@router.get("/me")
def me(current: dict = Depends(get_current_user)):
    """JWT 自检接口：携带有效 token 才能访问，返回当前用户信息。"""
    return {"id": int(current["sub"]), "userName": current["name"]}


@router.get("/userList")
def get_user_list(db: Session = Depends(get_db)):
    """获取全量用户列表"""
    rows = db.scalars(select(User)).all()
    return { 'message': '查询成功', 'data': rows }
