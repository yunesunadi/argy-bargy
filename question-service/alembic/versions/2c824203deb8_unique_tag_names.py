"""unique tag names

Revision ID: 2c824203deb8
Revises: 66325eca9e7a
Create Date: 2026-12-13 13:33:45.186641

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2c824203deb8'
down_revision: Union[str, Sequence[str], None] = '66325eca9e7a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Fails without changing anything if two tags already share a name.
    op.create_index('uq_tags_lower_name', 'tags', [sa.text('lower(name)')], unique=True)


def downgrade() -> None:
    op.drop_index('uq_tags_lower_name', table_name='tags')
