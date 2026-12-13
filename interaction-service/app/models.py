from sqlalchemy import Column, Integer, ForeignKey, Index, Text, String, Enum, UniqueConstraint
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.sql.expression import text
from sqlalchemy.sql.sqltypes import TIMESTAMP

from .database import Base
from .enums import EntityType, VoteType

# The columns are plain text in the database, holding the names: QUESTION, UP.
# SQLAlchemy turns them into our enums and back, and refuses anything else.
EntityColumn = Enum(EntityType, native_enum=False)
VoteColumn = Enum(VoteType, native_enum=False)


class Bookmark(Base):
  __tablename__ = "bookmarks"
  __table_args__ = (UniqueConstraint("question_id", "user_id", name="uq_bookmarks_question_id_user_id"),)

  id = Column(Integer, primary_key=True, nullable=False)
  question_id = Column(Integer, nullable=False)
  user_id = Column(Integer, nullable=False, index=True)
  created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
  updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'), onupdate=text('now()'))

class Comment(Base):
  __tablename__ = "comments"
  __table_args__ = (Index("ix_comments_entity_entity_id", "entity", "entity_id"),)

  id = Column(Integer, primary_key=True, nullable=False)
  body = Column(Text, nullable=False)
  entity = Column(EntityColumn, nullable=False)
  entity_id = Column(Integer, nullable=False)
  author_id = Column(Integer, nullable=False, index=True)
  created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
  updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'), onupdate=text('now()'))

class Vote(Base):
  __tablename__ = "votes"
  __table_args__ = (UniqueConstraint("entity", "entity_id", "user_id", name="uq_votes_entity_entity_id_user_id"),)

  id = Column(Integer, primary_key=True, nullable=False)
  entity = Column(EntityColumn, nullable=False)
  entity_id = Column(Integer, nullable=False)
  type = Column(VoteColumn, nullable=False)
  user_id = Column(Integer, nullable=False, index=True)
  created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
  updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'), onupdate=text('now()'))
