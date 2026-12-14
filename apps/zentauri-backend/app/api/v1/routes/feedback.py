from secrets import compare_digest
from typing import Annotated

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.v1.routes.contact_us import get_contact_form_repository
from app.core.config import settings
from app.repositories.contact_us import ContactFormRepository
from app.schemas.form import FeedbackPage

router = APIRouter()
bearer = HTTPBearer(auto_error=False)


def require_feedback_reader(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> None:
    configured = settings.feedback_reader_token
    secret = configured.get_secret_value() if configured else ""
    if len(secret) < 32:
        raise HTTPException(status_code=404, detail="Not found")
    if credentials is None or not compare_digest(
        credentials.credentials.encode(), secret.encode()
    ):
        raise HTTPException(
            status_code=401,
            detail="Unauthorized",
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.get("", response_model=FeedbackPage, dependencies=[Depends(require_feedback_reader)])
async def list_feedback(
    response: Response,
    repository: Annotated[ContactFormRepository, Depends(get_contact_form_repository)],
    motion_studio: bool = False,
    before: Annotated[str | None, Query(pattern=r"^[a-f0-9]{24}$")] = None,
) -> FeedbackPage:
    response.headers["Cache-Control"] = "private, no-store"
    return await repository.list_for_admin(
        motion_studio=motion_studio,
        before=ObjectId(before) if before is not None else None,
    )
