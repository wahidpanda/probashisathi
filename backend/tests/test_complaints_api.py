from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.services import auth as auth_service
from app.services.auth import ensure_worker_profile
from app.db.models import Complaint, ComplaintStatus


def _session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_create_complaint_requires_legal_ack():
    from fastapi.testclient import TestClient
    from app.main import app
    from app.api.deps import get_current_user
    from app.db.session import get_db

    db = _session()
    data = auth_service.request_magic_link(db, "c@example.com")
    user = auth_service.verify_magic_link(db, "c@example.com", code=data["login_code"])
    ensure_worker_profile(db, user)
    token = auth_service.create_access_token(user.id)

    def override_db():
        try:
            yield db
        finally:
            pass

    def override_user():
        return user

    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_current_user] = override_user
    client = TestClient(app)
    try:
        r = client.post(
            "/complaints/",
            json={
                "draft_md": "A" * 25,
                "legal_ack": False,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert r.status_code == 400
        r2 = client.post(
            "/complaints/",
            json={
                "draft_md": "Valid complaint text here with enough length.",
                "legal_ack": True,
                "submit_for_review": True,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert r2.status_code == 200
        row = db.query(Complaint).first()
        assert row and row.status == ComplaintStatus.pending_review
    finally:
        app.dependency_overrides.clear()