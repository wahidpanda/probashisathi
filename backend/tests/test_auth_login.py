from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.services import auth as auth_service


def _session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_magic_link_and_verify_with_code():
    db = _session()
    data = auth_service.request_magic_link(db, "worker@example.com")
    assert "magic_link" in data
    assert len(data["login_code"]) == 6
    user = auth_service.verify_magic_link(db, "worker@example.com", code=data["login_code"])
    assert user is not None
    assert user.email == "worker@example.com"
    # single use
    assert auth_service.verify_magic_link(db, "worker@example.com", code=data["login_code"]) is None


def test_magic_link_url_token():
    db = _session()
    data = auth_service.request_magic_link(db, "b@example.com")
    token = data["magic_link"].split("token=")[1].split("&")[0]
    user = auth_service.verify_magic_link(db, "b@example.com", token=token)
    assert user is not None
    assert user.public_uid and user.public_uid.startswith("PS-")


def test_telegram_uid_login_flow():
    db = _session()
    data = auth_service.request_magic_link(db, "tguser@example.com")
    web_user = auth_service.verify_magic_link(db, "tguser@example.com", code=data["login_code"])
    assert web_user and web_user.public_uid
    started = auth_service.start_telegram_uid_login(db, "tg-999", "tguser@example.com")
    assert started is not None
    linked = auth_service.complete_telegram_uid_login(db, "tg-999", web_user.public_uid, display_name="Wahid")
    assert linked is not None
    assert linked.telegram_id == "tg-999"
    assert linked.display_name == "Wahid"


def test_telegram_uid_relink_clears_previous_account():
    db = _session()
    data_a = auth_service.request_magic_link(db, "first@example.com")
    user_a = auth_service.verify_magic_link(db, "first@example.com", code=data_a["login_code"])
    user_a.telegram_id = "tg-424242"
    db.commit()

    data_b = auth_service.request_magic_link(db, "second@example.com")
    user_b = auth_service.verify_magic_link(db, "second@example.com", code=data_b["login_code"])
    auth_service.start_telegram_uid_login(db, "tg-424242", "second@example.com")
    linked = auth_service.complete_telegram_uid_login(db, "tg-424242", user_b.public_uid)
    assert linked is not None
    assert linked.id == user_b.id
    db.refresh(user_a)
    assert user_a.telegram_id is None
    assert linked.telegram_id == "tg-424242"