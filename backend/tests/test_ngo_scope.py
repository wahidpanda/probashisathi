from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.models import NgoOrganization, User, UserRole
from app.services import auth as auth_service
from app.services.ngo_scope import dashboard_metrics, worker_profiles_for_ngo


def _session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_worker_ngo_assignment_scopes_dashboard():
    db = _session()
    org = NgoOrganization(name="Test NGO", slug="test-ngo", active=True)
    db.add(org)
    db.commit()

    data = auth_service.request_magic_link(db, "w@example.com")
    user = auth_service.verify_magic_link(db, "w@example.com", code=data["login_code"])
    assert user
    auth_service.assign_worker_ngo(db, user, org.id)

    other_org = NgoOrganization(name="Other", slug="other", active=True)
    db.add(other_org)
    db.commit()
    data2 = auth_service.request_magic_link(db, "x@example.com")
    user2 = auth_service.verify_magic_link(db, "x@example.com", code=data2["login_code"])
    auth_service.assign_worker_ngo(db, user2, other_org.id)

    workers = worker_profiles_for_ngo(db, org.id)
    assert len(workers) == 1
    assert workers[0].user_id == user.id
    m = dashboard_metrics(db, org.id)
    assert m["workers"] == 1