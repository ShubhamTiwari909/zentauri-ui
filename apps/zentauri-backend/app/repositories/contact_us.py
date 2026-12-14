from datetime import UTC, datetime, timedelta

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorCollection

from app.schemas.form import FeedbackPage, FeedbackSubmission, FormCreate, FormReceipt

CONTACT_RETENTION_DAYS = 180


def as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


class ContactFormRepository:
    def __init__(self, collection: AsyncIOMotorCollection) -> None:
        self.collection = collection

    async def create(self, payload: FormCreate) -> FormReceipt:
        now = datetime.now(UTC)
        document = payload.model_dump()
        document["created_at"] = now
        document["updated_at"] = now
        document["expires_at"] = now + timedelta(days=CONTACT_RETENTION_DAYS)

        result = await self.collection.insert_one(document)
        return FormReceipt(id=str(result.inserted_id))

    async def list_for_admin(
        self, *, motion_studio: bool, before: ObjectId | None
    ) -> FeedbackPage:
        page_size = 25
        query = {}
        if motion_studio:
            query["subject"] = {"$regex": r"\bmotion\s+studio\b", "$options": "i"}
        if before is not None:
            query["_id"] = {"$lt": before}

        results = await (
            self.collection.find(
                query, {"name": 1, "email": 1, "subject": 1, "message": 1, "created_at": 1}
            )
            .sort("_id", -1)
            .limit(page_size + 1)
            .to_list(length=page_size + 1)
        )
        submissions = [
            FeedbackSubmission(
                id=str(document["_id"]),
                name=document["name"],
                email=document["email"],
                subject=document["subject"],
                message=document["message"],
                created_at=as_utc(document.get("created_at") or document["_id"].generation_time),
            )
            for document in results[:page_size]
        ]
        next_cursor = submissions[-1].id if len(results) > page_size else None
        return FeedbackPage(submissions=submissions, next_cursor=next_cursor)
