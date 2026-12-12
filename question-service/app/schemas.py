from pydantic import BaseModel, Field, StringConstraints
from datetime import datetime
from typing import Annotated, List

class QuestionBase(BaseModel):
  title: str
  body: str
  tags: List[int]


# The limits apply only to what users send. Responses must still accept older,
# longer posts and tags, so they stay out of QuestionBase and TagBase.
class QuestionCreate(QuestionBase):
  title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
  body: Annotated[str, StringConstraints(max_length=30000, pattern=r"\S")]
  tags: Annotated[List[int], Field(min_length=1, max_length=4)]

class QuestionUpdate(QuestionCreate):
  pass

class TagBase(BaseModel):
  name: str
  description: str

TagDescription = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]

class TagCreate(TagBase):
  name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=35)]
  description: TagDescription

class TagUpdate(BaseModel):
  description: TagDescription

class TagInfo(BaseModel):
  id: int
  name: str
  description: str


class Tag(TagBase):
  id: int
  user_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

class Question(QuestionBase):
  id: int
  author_id: int
  tags: List[TagInfo]
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

class QuestionResponse(QuestionBase):
  id: int
  author_id: int
  tags: List[int]
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True
