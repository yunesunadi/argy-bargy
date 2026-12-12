from pydantic import BaseModel, StringConstraints
from datetime import datetime
from typing import Annotated

# The limit applies only to what users send, so older, longer answers still load.
NewBody = Annotated[str, StringConstraints(max_length=30000, pattern=r"\S")]

class AnswerBase(BaseModel):
  body: str
  question_id: int

class AnswerCreate(AnswerBase):
  body: NewBody

class AnswerUpdate(BaseModel):
  body: NewBody

class Answer(AnswerBase):
  id: int
  author_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

class AnswerInfo(BaseModel):
  answers_count: int
  has_right_answer: bool

class RightAnswerCreate(BaseModel):
  answer_id: int

class RightAnswer(RightAnswerCreate):
  id: int
  user_id: int
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True