from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimeMixin
from app.models.tag import note_tag


class Note(Base, TimeMixin):
    __tablename__ = 'note'

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64))
    description: Mapped[str | None] = mapped_column(String(256), default=None)
    content: Mapped[str] = mapped_column(Text)
    author: Mapped[str] = mapped_column(String(64))
    update_user: Mapped[str] = mapped_column(String(64))
    deleted: Mapped[bool | None] = mapped_column(default=False)

    tags: Mapped[list['Tag']] = relationship(
        secondary=note_tag,
        back_populates='notes',
    )
