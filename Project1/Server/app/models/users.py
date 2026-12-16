from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    userName: Mapped[str] = mapped_column(String(64))
    password: Mapped[str] = mapped_column(String(64))
    email: Mapped[str | None] = mapped_column(String(64), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    age: Mapped[int] = mapped_column(default=0)
    sex: Mapped[int] = mapped_column(default=1)
    create_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
