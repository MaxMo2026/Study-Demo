from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

from enum import StrEnum


class StatusEnum(StrEnum):
    TODO = "todo"
    DOING = "doing"
    DONE = "done"


class Tasks(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int]
    title: Mapped[str] = mapped_column(max_length=64, min_length=4)
    description: Mapped[str | None] = mapped_column(max_length=256)
    status: Mapped[StatusEnum] = mapped_column(default=StatusEnum.TODO)
    priority: Mapped[int] = mapped_column(min=1, max=3)
    due_date: Mapped[datetime] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())
