from fastapi import FastAPI, Response, status, HTTPException, Depends, APIRouter
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import List, Optional
from sqlalchemy import func, select
from .. import models, schemas
from ..database import get_db
from ..oauth2 import get_current_user_id

router = APIRouter(prefix="/tags", tags=['Tags'])

@router.get("/", response_model=List[schemas.Tag])
def get_tags(
  db: Session = Depends(get_db), 
  limit: Optional[int] = None, 
  skip: Optional[int] = None, 
  search: Optional[str] = ""
):
  tags = (
    db.query(models.Tag)
      .filter(models.Tag.name.icontains(search, autoescape=True))
      .order_by(models.Tag.created_at.desc())
      .limit(limit)
      .offset(skip)
      .all()
  )
  return tags

@router.get("/count")
def get_tags_count(
  db: Session = Depends(get_db),
  search: Optional[str] = "",
):
  return (
    db.query(models.Tag)
      .filter(models.Tag.name.icontains(search, autoescape=True))
      .count()
  )


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=schemas.Tag)
def create_tag(tag: schemas.TagCreate, db: Session = Depends(get_db), user_id: int = Depends(get_current_user_id)):
  name_taken = HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A tag with this name already exists")

  taken = db.query(models.Tag.id).filter(func.lower(models.Tag.name) == func.lower(tag.name)).first()

  if taken:
    raise name_taken

  new_tag = models.Tag(user_id=user_id, **tag.model_dump())

  db.add(new_tag)
  try:
    db.commit()
  except IntegrityError: # someone else created it just now
    db.rollback()
    raise name_taken
  db.refresh(new_tag)

  return new_tag


@router.get("/{id}", response_model=schemas.Tag)
def get_tag(id: int, db: Session = Depends(get_db)):
  tag = db.query(models.Tag).filter(models.Tag.id == id).first()

  if not tag:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"tag with id: {id} was not found")

  return tag

@router.put("/{id}", response_model=schemas.Tag)
def update_tag(id: int, updated_tag: schemas.TagUpdate, db: Session = Depends(get_db), user_id: int = Depends(get_current_user_id)):
  tag_query = db.query(models.Tag).filter(models.Tag.id == id)

  tag = tag_query.first()

  if tag == None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"tag with id: {id} does not exist")

  if tag.user_id != user_id:
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not the owner of this tag")

  tag_query.update(updated_tag.model_dump(), synchronize_session=False)

  db.commit()

  return tag_query.first()

def ensure_tags_exist(tag_ids: List[int], db: Session) -> None:
  """Reject questions with tags that don't exist. Tags are never deleted, so checking once is enough."""
  found = db.scalars(select(models.Tag.id).where(models.Tag.id.in_(tag_ids))).all()
  missing = sorted(set(tag_ids) - set(found))

  if missing:
    raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=f"Tags {missing} do not exist")

def expand_tags(questions: List[models.Question], db: Session) -> None:
  """Replaces the tag IDs of each question with the tags. One query, however many questions."""
  ids = {tag_id for question in questions for tag_id in question.tags}

  if not ids:
    return

  tags = {
    tag.id: schemas.TagInfo(id=tag.id, name=tag.name, description=tag.description)
    for tag in db.query(models.Tag).filter(models.Tag.id.in_(ids)).all()
  }

  for question in questions:
    # IDs that match no tag are left out.
    question.tags = [tags[tag_id] for tag_id in sorted(set(question.tags)) if tag_id in tags]
