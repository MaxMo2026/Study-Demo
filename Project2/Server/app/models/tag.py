from sqlalchemy import String, Table, Column, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

# 多对多关联表：一张笔记可有多个标签，一个标签可属于多张笔记
note_tag = Table(
    'note_tag',
    Base.metadata,
    Column('note_id', ForeignKey('note.id'), primary_key=True),
    Column('tag_id', ForeignKey('tag.id'), primary_key=True),
)


class Tag(Base):
    __tablename__ = 'tag'

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64), unique=True, index=True)

    notes: Mapped[list['Note']] = relationship(
        secondary=note_tag,
        back_populates='tags',
    )
