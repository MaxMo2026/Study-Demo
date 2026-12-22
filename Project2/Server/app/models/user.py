from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class User(Base):
    __tablename__ = "user"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    # 只存 bcrypt 哈希，绝不存明文
    password: Mapped[str] = mapped_column(String(256))
    phone: Mapped[str | None] = mapped_column(String(11), nullable=True)
    email: Mapped[str | None] = mapped_column(String(52), nullable=True)
    age: Mapped[int] = mapped_column(Integer, default=0)
    role: Mapped[str] = mapped_column(String(52), default="user")
    created_at: Mapped[object] = mapped_column(
        DateTime, server_default=func.now()
    )
