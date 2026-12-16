from datetime import datetime
from enum import IntEnum, StrEnum

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class StatusEnum(StrEnum):
    TODO = "todo"
    DOING = "doing"
    DONE = "done"


class PriorityEnum(IntEnum):
    HIGH = 1
    MIDDLE = 2
    LOW = 3


class Tasks(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int]
    title: Mapped[str] = mapped_column(String(64))
    description: Mapped[str | None] = mapped_column(String(256), nullable=True)
    status: Mapped[str] = mapped_column(default="todo")
    priority: Mapped[int] = mapped_column(default=2)
    due_date: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
