from enum import IntEnum

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class SexEnum(IntEnum):
    MALE = 1
    FEMALE = 0


class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    userName: str
    password: str
    email: EmailStr | None = None
    phone: str | None = Field(min_length=11, max_length=11, default=None)
    age: int = Field(ge=0, le=120, default=20)
    sex: SexEnum = SexEnum.MALE


class RegisterReq(User):
    confirm_pwd: str = Field(exclude=True)

    @model_validator(mode="after")
    def check_pwd(self):
        if self.password != self.confirm_pwd:
            raise ValueError("两次密码输入不一致")

        if self.email is None and self.phone is None:
            raise ValueError("请输入手机号或邮箱")

        return self


class LoginReq(BaseModel):
    userName: str
    password: str


class UserOut(User):
    id: int
