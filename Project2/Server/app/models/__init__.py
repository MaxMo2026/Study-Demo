"""模型汇总：让 Alembic / create_tables 通过 Base.metadata 收集到所有表。"""

from app.models.user import User
from app.models.note import Note
from app.models.tag import Tag, note_tag
from app.models.favorite import Favorite

__all__ = ["User", 'Note', 'Tag', 'note_tag', 'Favorite']
