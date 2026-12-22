from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CreateNoteIn(BaseModel):
    name: str = Field(min_length=4, max_length=64)
    description: str | None = Field(default=None)
    content: str = Field(default='')
    tags: list[str] = Field(default_factory=list)


class UpdateNoteIn(BaseModel):
    name: str | None = Field(default=None, min_length=4, max_length=64)
    description: str | None = Field(default=None)
    content: str | None = Field(default=None)
    tags: list[str] | None = Field(default=None)


class NoteBase(BaseModel):
    id: int
    name: str
    description: str | None = None
    content: str
    create_time: datetime
    update_time: datetime


class CreateNoteOut(NoteBase):
    model_config = ConfigDict(from_attributes=True)

    tags: list[str]

    @field_validator('tags', mode='before')
    @classmethod
    def tags_to_names(cls, value):
        """把 ORM 的 Tag 对象列表转成标签名字符串列表。"""
        return [tag.name if hasattr(tag, 'name') else tag for tag in value]


class NoteOut(CreateNoteOut):
    """完整笔记响应：列表 / 详情 / 创建接口共用一份契约。"""

    author: str
    update_user: str
    deleted: bool | None = None


class FavoriteListOut(BaseModel):
    """收藏列表响应：message 包一层，data 复用笔记响应契约。"""

    message: str
    data: list[NoteOut]
