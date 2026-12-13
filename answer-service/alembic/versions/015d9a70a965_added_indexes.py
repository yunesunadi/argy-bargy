"""added indexes

Revision ID: 015d9a70a965
Revises: d49156be90e0
Create Date: 2026-12-13 13:16:39.385972

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '015d9a70a965'
down_revision: Union[str, Sequence[str], None] = 'd49156be90e0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index('ix_answers_question_id', 'answers', ['question_id'])
    op.create_index('ix_answers_author_id', 'answers', ['author_id'])
    op.create_index('ix_right_answers_user_id', 'right_answers', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_right_answers_user_id', table_name='right_answers')
    op.drop_index('ix_answers_author_id', table_name='answers')
    op.drop_index('ix_answers_question_id', table_name='answers')
