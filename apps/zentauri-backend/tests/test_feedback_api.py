from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from bson import ObjectId
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api.v1.routes.contact_us import get_contact_form_repository
from app.core.config import settings
from app.repositories.contact_us import ContactFormRepository
from app.schemas.form import FeedbackPage
from main import app

PATH = f"{settings.api_v1_prefix}/admin/feedback"
TOKEN = "test-feedback-reader-token-at-least-32"
client = TestClient(app, base_url="http://localhost")


def test_admin_feedback_is_disabled_without_configuration(monkeypatch):
    monkeypatch.setattr(settings, "feedback_reader_token", None)
    assert client.get(PATH).status_code == 404


def test_admin_feedback_requires_a_valid_service_token(monkeypatch):
    monkeypatch.setattr(settings, "feedback_reader_token", SecretStr(TOKEN))
    assert client.get(PATH).status_code == 401
    assert client.get(PATH, headers={"Authorization": "Bearer invalid"}).status_code == 401


def test_authorized_request_uses_filter_and_cursor(monkeypatch):
    monkeypatch.setattr(settings, "feedback_reader_token", SecretStr(TOKEN))
    repository = SimpleNamespace(
        list_for_admin=AsyncMock(return_value=FeedbackPage(submissions=[], next_cursor=None))
    )
    monkeypatch.setitem(app.dependency_overrides, get_contact_form_repository, lambda: repository)
    before = ObjectId()
    headers = {"Authorization": f"Bearer {TOKEN}"}
    assert client.get(PATH, params={"before": "invalid"}, headers=headers).status_code == 422

    response = client.get(
        PATH, params={"motion_studio": "true", "before": str(before)}, headers=headers
    )

    assert response.status_code == 200
    assert response.headers["Cache-Control"] == "private, no-store"
    repository.list_for_admin.assert_awaited_once_with(motion_studio=True, before=before)


def test_repository_filters_and_caps_page(monkeypatch):
    monkeypatch.setattr(settings, "feedback_reader_token", SecretStr(TOKEN))
    documents = [
        {
            "_id": ObjectId(),
            "name": "Sample",
            "email": "sample@example.test",
            "subject": "Motion Studio feedback",
            "message": "A sample for the inbox.",
            "phone": "legacy field",
            "created_at": datetime(2026, 12, 14),
        }
        for _ in range(26)
    ]
    query_cursor = Mock()
    query_cursor.sort.return_value = query_cursor
    query_cursor.limit.return_value = query_cursor
    query_cursor.to_list = AsyncMock(return_value=documents)
    collection = SimpleNamespace(find=Mock(return_value=query_cursor))
    repository = ContactFormRepository(collection)
    monkeypatch.setitem(app.dependency_overrides, get_contact_form_repository, lambda: repository)

    before = ObjectId()
    response = client.get(
        PATH,
        params={"motion_studio": "true", "before": str(before)},
        headers={"Authorization": f"Bearer {TOKEN}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data["submissions"]) == 25
    assert "phone" not in data["submissions"][0]
    assert data["submissions"][0]["created_at"] == datetime(2026, 12, 14, tzinfo=UTC).isoformat().replace("+00:00", "Z")
    assert data["next_cursor"] == str(documents[24]["_id"])
    assert collection.find.call_args.args[0] == {
        "subject": {"$regex": r"\bmotion\s+studio\b", "$options": "i"},
        "_id": {"$lt": before},
    }
    query_cursor.sort.assert_called_once_with("_id", -1)
    query_cursor.limit.assert_called_once_with(26)
