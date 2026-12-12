from pydantic import BaseModel, StringConstraints
from datetime import datetime
from typing import Annotated

from .enums import EntityType, VoteType


class BookmarkBase(BaseModel):
  question_id: int

class BookmarkCreate(BookmarkBase):
  pass

class Bookmark(BookmarkBase):
  id: int
  user_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

# The limit applies only to what users send, so older, longer comments still load.
NewCommentBody = Annotated[str, StringConstraints(max_length=1000, pattern=r"\S")]

class CommentBase(BaseModel):
  body: str
  entity: EntityType
  entity_id: int

class CommentCreate(CommentBase):
  body: NewCommentBody

class CommentUpdate(BaseModel):
  body: NewCommentBody

class Comment(CommentBase):
  id: int
  author_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

class VoteBase(BaseModel):
  entity: EntityType
  entity_id: int
  type: VoteType

class VoteCreate(VoteBase):
  pass

class VoteUpdate(BaseModel):
  type: VoteType

class Vote(VoteBase):
  id: int
  user_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

class VoteInfo(BaseModel):
  upvotes_count: int
  downvotes_count: int

class BookmarkInfo(BaseModel):
  bookmarks_count: int
