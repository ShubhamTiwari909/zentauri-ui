from datetime import UTC, datetime, timedelta

from motor.motor_asyncio import AsyncIOMotorCollection

from app.schemas.form import FormCreate, FormReceipt

CONTACT_RETENTION_DAYS = 180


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
