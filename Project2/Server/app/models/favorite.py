from datetime import datetime

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimeMixin


class Favorite(Base, TimeMixin):
    __tablename__='favorite'

    note_id: Mapped[int] = mapped_column(ForeignKey('note.id'), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('user.id'), primary_key=True)