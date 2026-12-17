import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.services import auth as auth_service


def _sqlite_session_factory():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)


@pytest.fixture
def telegram_sqlite_db(monkeypatch):
    """Telegram webhook uses SessionLocal directly; CI has no Postgres."""
    SessionLocal = _sqlite_session_factory()
    db = SessionLocal()
    data = auth_service.request_magic_link(db, "user@example.com")
    auth_service.verify_magic_link(db, "user@example.com", code=data["login_code"])
    monkeypatch.setattr("app.bots.telegram.SessionLocal", SessionLocal)
    yield
    db.close()