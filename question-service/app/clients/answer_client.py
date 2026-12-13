import httpx
from fastapi import HTTPException, status
from ..config import settings

def fetch_answered_question_ids() -> list[int]:
  """The IDs of all questions that have at least one answer."""
  url = f"{settings.answer_service_base_url.rstrip('/')}/answers/question_ids_list"

  try:
    with httpx.Client(timeout=5.0) as client:
      response = client.get(url)
  except httpx.RequestError as exc:
    raise HTTPException(
      status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
      detail=f"Answer service unreachable: {exc}",
    ) from exc

  try:
    response.raise_for_status()
  except httpx.HTTPStatusError as exc:
    raise HTTPException(
      status_code=status.HTTP_502_BAD_GATEWAY,
      detail=f"Answer service error: {exc}",
    ) from exc

  return response.json()
