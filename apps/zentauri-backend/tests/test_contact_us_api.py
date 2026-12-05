"""Endpoint smoke tests for the contact-us API.

These run without a real MongoDB: the repository dependency is overridden with an
in-memory fake, and the rate limiter is disabled. TestClient is constructed
without the `with` context manager so the app lifespan (which would connect to
MongoDB) never runs.
"""

from collections.abc import Iterator
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.api.v1.routes.contact_us import get_contact_form_repository
from app.core.config import settings
from app.core.rate_limit import limiter
from app.repositories.contact_us import ContactFormRepository
from app.schemas.form import FormCreate, FormReceipt
from main import app

PREFIX = f"{settings.api_v1_prefix}/contact-us"

VALID_PAYLOAD = {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "subject": "Demo request",
    "message": "I would like to learn more about Zentauri.",
}


class FakeContactFormRepository:
    """Minimal in-memory stand-in for ContactFormRepository."""

    async def create(self, payload: FormCreate) -> FormReceipt:
        return FormReceipt(id="submission-id")


@pytest.fixture
def client() -> Iterator[TestClient]:
    repo = FakeContactFormRepository()
    app.dependency_overrides[get_contact_form_repository] = lambda: repo
    limiter.enabled = False
    try:
        # base_url host must be in settings.allowed_hosts (TrustedHostMiddleware).
        yield TestClient(app, base_url="http://localhost")
    finally:
        app.dependency_overrides.pop(get_contact_form_repository, None)
        limiter.enabled = True


def test_health_check_reports_ok(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_submission_returns_201_with_id(client: TestClient) -> None:
    response = client.post(PREFIX, data=VALID_PAYLOAD)
    assert response.status_code == 201
    assert response.json() == {"id": "submission-id"}


def test_create_rejects_missing_required_field(client: TestClient) -> None:
    payload = {k: v for k, v in VALID_PAYLOAD.items() if k != "message"}
    response = client.post(PREFIX, data=payload)
    assert response.status_code == 422


def test_create_rejects_message_below_minimum_length(client: TestClient) -> None:
    response = client.post(PREFIX, data={**VALID_PAYLOAD, "message": "too short"})
    assert response.status_code == 422


@pytest.mark.parametrize(("suffix", "status_code"), [("", 405), ("/submission-id", 404)])
def test_contact_submissions_cannot_be_read(
    client: TestClient, suffix: str, status_code: int
) -> None:
    response = client.get(f"{PREFIX}{suffix}")
    assert response.status_code == status_code


def test_new_records_expire_after_180_days(client: TestClient) -> None:
    collection = SimpleNamespace(
        insert_one=AsyncMock(return_value=SimpleNamespace(inserted_id="submission-id"))
    )
    repository = ContactFormRepository(collection)
    app.dependency_overrides[get_contact_form_repository] = lambda: repository

    response = client.post(PREFIX, data={**VALID_PAYLOAD, "phone": "+919876543210"})

    assert response.status_code == 201
    collection.insert_one.assert_awaited_once()
    document = collection.insert_one.call_args.args[0]
    assert "phone" not in document
    assert document["expires_at"] - document["created_at"] == timedelta(days=180)
