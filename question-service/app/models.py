from sqlalchemy import Column, Index, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.sql.expression import text
from sqlalchemy.sql.sqltypes import TIMESTAMP

from .database import Base


class Question(Base):
  __tablename__ = "questions"
  # GIN indexes each value inside the list, so one tag can be looked up.
  __table_args__ = (Index("ix_questions_tags", "tags", postgresql_using="gin"),)

  id = Column(Integer, primary_key=True, nullable=False)
  title = Column(String, nullable=False)
  body = Column(Text, nullable=False)
  tags = Column(ARRAY(Integer), nullable=False)
  author_id = Column(Integer, nullable=False, index=True)
  created_at = Column(TIMESTAMP(timezone=True), nullable=False, index=True, server_default=text('now()'))
  updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'), onupdate=text('now()'))

class Tag(Base):
  __tablename__ = "tags"

  id = Column(Integer, primary_key=True, nullable=False)
  name = Column(String, nullable=False)
  description = Column(Text, nullable=False)
  user_id = Column(Integer, nullable=False)
  created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
  updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'), onupdate=text('now()'))

# On the lowercase name, so "Python" and "python" can't both exist.
Index("uq_tags_lower_name", func.lower(Tag.name), unique=True)
