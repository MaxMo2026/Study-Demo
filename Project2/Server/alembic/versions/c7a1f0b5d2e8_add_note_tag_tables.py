"""add note, tag and note_tag tables

Revision ID: c7a1f0b5d2e8
Revises: d73c54cccd91
Create Date: 2026-12-22 23:00:00.000000

手工编写：补齐笔记业务基础表，保证后续 favorite 迁移的外键依赖可用。
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c7a1f0b5d2e8'
down_revision: Union[str, None] = 'd73c54cccd91'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'note',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('name', sa.String(length=64), nullable=False),
        sa.Column('description', sa.String(length=256), nullable=True),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('author', sa.String(length=64), nullable=False),
        sa.Column('update_user', sa.String(length=64), nullable=False),
        sa.Column('deleted', sa.Boolean(), server_default=sa.false(), nullable=True),
        sa.Column('create_time', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('update_time', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_note_deleted', 'note', ['deleted'])

    op.create_table(
        'tag',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('name', sa.String(length=64), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_tag_name'), 'tag', ['name'], unique=True)

    op.create_table(
        'note_tag',
        sa.Column('note_id', sa.Integer(), nullable=False),
        sa.Column('tag_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['note_id'], ['note.id']),
        sa.ForeignKeyConstraint(['tag_id'], ['tag.id']),
        sa.PrimaryKeyConstraint('note_id', 'tag_id'),
    )
    op.create_index('ix_note_tag_tag_id', 'note_tag', ['tag_id'])


def downgrade() -> None:
    op.drop_index('ix_note_tag_tag_id', table_name='note_tag')
    op.drop_table('note_tag')
    op.drop_index(op.f('ix_tag_name'), table_name='tag')
    op.drop_table('tag')
    op.drop_index('ix_note_deleted', table_name='note')
    op.drop_table('note')
