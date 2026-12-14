from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class FormCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    subject: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=10, max_length=5000)

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    @field_validator("name", "subject", "message")
    @classmethod
    def reject_blank_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field cannot be blank.")
        return value


class FormReceipt(BaseModel):
    id: str


class FeedbackSubmission(BaseModel):
    id: str
    name: str
    email: str
    subject: str
    message: str
    created_at: datetime


class FeedbackPage(BaseModel):
    submissions: list[FeedbackSubmission]
    next_cursor: str | None
