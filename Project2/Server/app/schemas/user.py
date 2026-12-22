"""用户相关请求/响应模型。

字段名与前端契约对齐（见 Web/src/types/login.ts）：
- 注册请求  { userName, password, confirm_pwd } -> { id, userName }
- 登录请求  { userName, password }              -> { id, userName, token }
"""

from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    userName: str = Field(..., min_length=4, max_length=64, description="用户名")
    password: str = Field(..., min_length=6, max_length=64, description="密码")
    confirm_pwd: str = Field(..., min_length=6, max_length=64, description="确认密码")
    phone: str | None = Field(None, min_length=11, max_length=11, description="手机号")
    email: EmailStr | None = Field(None, description="邮箱")


class RegisterOut(BaseModel):
    id: int
    userName: str


class LoginIn(BaseModel):
    userName: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=64)


class LoginOut(BaseModel):
    id: int
    userName: str
    token: str
