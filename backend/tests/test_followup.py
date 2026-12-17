import io
import zipfile
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.models import Complaint, ComplaintStatus, NgoOrganization, User, UserRole, WorkerProfile
from app.services.agency import agency_report, top_agencies
from app.services.followup import build_complaint_pack, followup_state, run_followups


def _db():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def _worker(db, ngo_id=None, tg=None):
    u = User(email=f"w{datetime.now().timestamp()}@x.com", role=UserRole.worker, ngo_organization_id=ngo_id, telegram_id=tg)
    db.add(u)
    db.flush()
    wp = WorkerProfile(user_id=u.id)
    db.add(wp)
    db.flush()
    return u, wp


def test_followup_stages_and_deadlines():
    now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    c = Complaint(worker_id="w", channel="BMET", status=ComplaintStatus.submitted, created_at=now - timedelta(days=40))
    c.action_log = [{"at": (now - timedelta(days=35)).isoformat(), "action": "submitted"}]
    s = followup_state(c, now)
    assert s["stage"] == "authority" and s["overdue"] and s["days_left"] < 0
    assert s["followup_letter_ready"]

    p = Complaint(worker_id="w", channel="OEP", status=ComplaintStatus.pending_review, created_at=now - timedelta(days=2))
    p.meta = {"sent_for_review_at": (now - timedelta(days=2)).isoformat()}
    s2 = followup_state(p, now)
    assert s2["stage"] == "ngo_review" and not s2["overdue"] and s2["days_left"] == 5


def test_run_followups_dedupes(monkeypatch):
    sent = []
    monkeypatch.setattr("app.services.followup.send_telegram", lambda chat, text: sent.append((chat, text)) or True)
    db = _db()
    ngo = NgoOrganization(name="N", slug="n")
    db.add(ngo)
    db.flush()
    staff = User(email="staff@x.com", role=UserRole.ngo, ngo_organization_id=ngo.id, telegram_id="555")
    db.add(staff)
    _, wp = _worker(db, ngo.id, tg="777")
    old = datetime.now(timezone.utc) - timedelta(days=40)
    db.add(Complaint(worker_id=wp.id, channel="BMET", status=ComplaintStatus.submitted, created_at=old, updated_at=old))
    db.commit()

    first = run_followups(db)
    assert first["reminders"] == 1 and first["telegram_sent"] == 2
    assert {c for c, _ in sent} == {"777", "555"}
    second = run_followups(db)
    assert second["reminders"] == 0
    row = db.query(Complaint).first()
    assert any(e["action"] == "auto_reminder" for e in row.action_log)


def test_agency_report_and_pack():
    db = _db()
    _, wp = _worker(db)
    db.add(Complaint(worker_id=wp.id, channel="OEP", draft_md="Agency R.L. 321 took 5 lakh", status=ComplaintStatus.draft, meta={"template_key": "illegal_fee"}))
    db.add(Complaint(worker_id=wp.id, channel="OEP", draft_md="text", status=ComplaintStatus.submitted, meta={"agency_license": "RL-321", "agency_name": "Fake Overseas Ltd"}))
    db.commit()
    rep = agency_report(db, "rl-321")
    assert rep["total_complaints"] == 2 and rep["affected_workers"] == 1
    assert rep["license"] == "RL-321"
    assert agency_report(db, "Fake Overseas")["total_complaints"] == 1
    assert top_agencies(db)[0]["key"] == "RL-321"

    c = db.query(Complaint).first()
    data = build_complaint_pack(db, c)
    names = zipfile.ZipFile(io.BytesIO(data)).namelist()
    assert "01_complaint.md" in names and "02_timeline.txt" in names
