"""added indexes

Revision ID: 66325eca9e7a
Revises: 5b62899b6708
Create Date: 2026-12-13 13:16:39.248750

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '66325eca9e7a'
down_revision: Union[str, Sequence[str], None] = '5b62899b6708'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index('ix_questions_author_id', 'questions', ['author_id'])
    op.create_index('ix_questions_created_at', 'questions', ['created_at'])
    op.create_index('ix_questions_tags', 'questions', ['tags'], postgresql_using='gin')


def downgrade() -> None:
    op.drop_index('ix_questions_tags', table_name='questions')
    op.drop_index('ix_questions_created_at', table_name='questions')
    op.drop_index('ix_questions_author_id', table_name='questions')
