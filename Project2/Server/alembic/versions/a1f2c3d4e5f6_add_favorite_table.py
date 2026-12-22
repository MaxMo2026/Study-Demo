"""add favorite table

Revision ID: a1f2c3d4e5f6
Revises: d73c54cccd91
Create Date: 2026-12-22 18:05:00.000000

手工编写（未用 autogenerate）：库中 task / project 为无模型的孤儿表，
autogenerate 会生成 drop_table 误删它们。
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1f2c3d4e5f6'
down_revision: Union[str, None] = 'c7a1f0b5d2e8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'favorite',
        sa.Column('note_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('create_time', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('update_time', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['note_id'], ['note.id']),
        sa.ForeignKeyConstraint(['user_id'], ['user.id']),
        sa.PrimaryKeyConstraint('note_id', 'user_id'),
    )
    # 列表页按收藏时间倒序查询：给 user_id + create_time 建联合索引
    op.create_index('ix_favorite_user_create', 'favorite', ['user_id', 'create_time'])


def downgrade() -> None:
    op.drop_index('ix_favorite_user_create', table_name='favorite')
    op.drop_table('favorite')
