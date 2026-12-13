from fastapi import BackgroundTasks, Query, Response, status, HTTPException, Depends, APIRouter
from sqlalchemy import func
from sqlalchemy.orm import Session
from typing import Dict, List, Optional
from .. import models, schemas
from ..database import get_db
from ..oauth2 import get_current_user_id
from ..clients.answer_client import fetch_answered_question_ids
from ..clients.cleanup_client import cleanup_question_data
from ..routers.tag import ensure_tags_exist, expand_tags

router = APIRouter(prefix="/questions", tags=['Questions'])

@router.get("/", response_model=List[schemas.Question])
def get_questions(
  db: Session = Depends(get_db), 
  limit: Optional[int] = None, 
  skip: Optional[int] = None, 
  search: Optional[str] = ""
):
  questions = (
    db.query(models.Question)
      .filter(models.Question.title.icontains(search, autoescape=True))
      .order_by(models.Question.created_at.desc())
      .limit(limit)
      .offset(skip)
      .all()
  )

  expand_tags(questions, db)

  return questions

@router.get("/count")
def get_questions_count(
  db: Session = Depends(get_db),
  search: Optional[str] = "",
):
  return (
    db.query(models.Question)
      .filter(models.Question.title.icontains(search, autoescape=True))
      .count()
  )

@router.get("/by_ids", response_model=List[schemas.Question])
def get_questions_by_ids(
  ids: List[int] = Query(default=[]),
  db: Session = Depends(get_db)
):
  if not ids:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ids are required")

  questions = db.query(models.Question).filter(models.Question.id.in_(ids)).all()

  expand_tags(questions, db)

  return questions

@router.get("/unanswered", response_model=List[schemas.Question])
def get_unanswered_questions(
  db: Session = Depends(get_db),
  limit: Optional[int] = None,
  skip: Optional[int] = None,
  search: Optional[str] = "",
  answered_ids: List[int] = Depends(fetch_answered_question_ids),
):
  questions = (
    db.query(models.Question)
      .filter(models.Question.title.icontains(search, autoescape=True))
      .filter(models.Question.id.not_in(answered_ids))
      .order_by(models.Question.created_at.desc())
      .limit(limit)
      .offset(skip)
      .all()
  )

  expand_tags(questions, db)

  return questions

@router.get("/unanswered/count")
def get_unanswered_questions_count(
  db: Session = Depends(get_db),
  search: Optional[str] = "",
  answered_ids: List[int] = Depends(fetch_answered_question_ids),
):
  return (
    db.query(models.Question)
      .filter(models.Question.title.icontains(search, autoescape=True))
      .filter(models.Question.id.not_in(answered_ids))
      .count()
  )

@router.get("/tagged/{tag_id}", response_model=List[schemas.Question])
def get_questions_tagged(
  tag_id: int,
  db: Session = Depends(get_db),
  limit: Optional[int] = None,
  skip: Optional[int] = None,
):
  questions = (
    db.query(models.Question)
      .filter(models.Question.tags.contains([tag_id]))
      .order_by(models.Question.created_at.desc())
      .limit(limit)
      .offset(skip)
      .all()
  )

  expand_tags(questions, db)

  return questions

@router.get("/tagged/{tag_id}/count")
def get_questions_tagged_count(tag_id: int, db: Session = Depends(get_db)):
  return db.query(models.Question).filter(models.Question.tags.contains([tag_id])).count()

@router.get("/count_by_author_ids", response_model=Dict[int, int])
def get_questions_count_by_author_ids(
  author_ids: List[int] = Query(default=[]),
  db: Session = Depends(get_db),
):
  if not author_ids:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="author ids are required")

  rows = (
    db.query(models.Question.author_id, func.count(models.Question.id))
      .filter(models.Question.author_id.in_(author_ids))
      .group_by(models.Question.author_id)
      .all()
  )

  # Authors without questions have no row, so start everyone at 0.
  return {author_id: 0 for author_id in author_ids} | {author_id: count for author_id, count in rows}

@router.get("/author/{author_id}", response_model=List[schemas.Question])
def get_questions_by_author(author_id: int, db: Session = Depends(get_db)):
  questions = db.query(models.Question).filter(models.Question.author_id == author_id).order_by(models.Question.created_at.desc()).all()
  
  expand_tags(questions, db)

  return questions

@router.get("/{id}", response_model=schemas.Question)
def get_question(id: int, db: Session = Depends(get_db)):
  question = db.query(models.Question).filter(models.Question.id == id).first()

  if not question:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"question with id: {id} was not found")

  expand_tags([question], db)

  return question

@router.post("/", status_code=status.HTTP_201_CREATED, response_model=schemas.QuestionResponse)
def create_question(question: schemas.QuestionCreate, db: Session = Depends(get_db), author_id: int = Depends(get_current_user_id)):
  ensure_tags_exist(question.tags, db)

  new_question = models.Question(author_id=author_id, **question.model_dump())

  db.add(new_question)
  db.commit()
  db.refresh(new_question)

  return new_question

@router.put("/{id}", response_model=schemas.QuestionResponse)
def update_question(id: int, updated_question: schemas.QuestionUpdate, db: Session = Depends(get_db), author_id: int = Depends(get_current_user_id)):
  question_query = db.query(models.Question).filter(models.Question.id == id)

  question = question_query.first()

  if question == None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"question with id: {id} does not exist")

  if question.author_id != author_id:
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not the author of this question")

  ensure_tags_exist(updated_question.tags, db)

  question_query.update(updated_question.model_dump(), synchronize_session=False)

  db.commit()

  return question_query.first()


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db), author_id: int = Depends(get_current_user_id)):
  question_query = db.query(models.Question).filter(models.Question.id == id)

  question = question_query.first()

  if question == None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"question with id: {id} does not exist")

  if question.author_id != author_id:
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not the author of this question")

  question_query.delete(synchronize_session=False)
  db.commit()

  background_tasks.add_task(cleanup_question_data, id)

  return Response(status_code=status.HTTP_204_NO_CONTENT)
