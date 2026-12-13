"""added indexes

Revision ID: 787e90951f93
Revises: a351169f596d
Create Date: 2026-12-13 13:16:39.521473

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '787e90951f93'
down_revision: Union[str, Sequence[str], None] = 'a351169f596d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index('ix_comments_entity_entity_id', 'comments', ['entity', 'entity_id'])
    op.create_index('ix_comments_author_id', 'comments', ['author_id'])
    op.create_index('ix_votes_user_id', 'votes', ['user_id'])
    op.create_index('ix_bookmarks_user_id', 'bookmarks', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_bookmarks_user_id', table_name='bookmarks')
    op.drop_index('ix_votes_user_id', table_name='votes')
    op.drop_index('ix_comments_author_id', table_name='comments')
    op.drop_index('ix_comments_entity_entity_id', table_name='comments')
