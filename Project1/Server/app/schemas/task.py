from datetime import datetime

from pydantic import BaseModel, Field

from app.models.tasks import PriorityEnum, StatusEnum


class CreateTaskIn(BaseModel):
    title: str
    description: str | None = None
    status: StatusEnum = Field(default=StatusEnum.TODO)
    priority: PriorityEnum = Field(default=PriorityEnum.MIDDLE)
    due_date: datetime | None = None


class UpdateTaskIn(BaseModel):
    """PATCH 局部更新：所有字段可选，未传的字段保持原值。"""

    title: str | None = Field(default=None, max_length=64)
    description: str | None = Field(default=None, max_length=256)
    status: StatusEnum | None = None
    priority: PriorityEnum | None = None
    due_date: datetime | None = None
