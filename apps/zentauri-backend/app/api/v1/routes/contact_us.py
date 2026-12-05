from typing import Annotated

from fastapi import APIRouter, Depends, Form, Request, status
from motor.motor_asyncio import AsyncIOMotorCollection

from app.core.config import settings
from app.core.database import get_contact_form_collection
from app.core.rate_limit import limiter
from app.repositories.contact_us import ContactFormRepository
from app.schemas.form import FormCreate, FormReceipt

router = APIRouter()


def get_contact_form_repository(
    collection: Annotated[AsyncIOMotorCollection, Depends(get_contact_form_collection)],
) -> ContactFormRepository:
    return ContactFormRepository(collection)


def form_payload(
    name: Annotated[str, Form(min_length=2, max_length=100)],
    email: Annotated[str, Form(max_length=254)],
    subject: Annotated[str, Form(min_length=2, max_length=160)],
    message: Annotated[str, Form(min_length=10, max_length=5000)],
) -> FormCreate:
    return FormCreate(
        name=name,
        email=email,
        subject=subject,
        message=message,
    )


@router.post("", response_model=FormReceipt, status_code=status.HTTP_201_CREATED)
@limiter.limit(settings.rate_limit_form_create)
async def create_form_submission(
    request: Request,
    payload: Annotated[FormCreate, Depends(form_payload)],
    repository: Annotated[ContactFormRepository, Depends(get_contact_form_repository)],
) -> FormReceipt:
    del request
    return await repository.create(payload)
