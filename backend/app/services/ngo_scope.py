from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models import (
    ChatMessage,
    Complaint,
    ComplaintStatus,
    User,
    UserRole,
    Violation,
    ViolationStatus,
    WorkerProfile,
)


def ngo_id_for_staff(user: User) -> str | None:
    return user.ngo_organization_id


def worker_profiles_for_ngo(db: Session, ngo_id: str) -> list[WorkerProfile]:
    users = (
        db.query(User)
        .filter(User.ngo_organization_id == ngo_id, User.role == UserRole.worker)
        .all()
    )
    if not users:
        return []
    user_ids = [u.id for u in users]
    return db.query(WorkerProfile).filter(WorkerProfile.user_id.in_(user_ids)).all()


def worker_user_map(db: Session, workers: list[WorkerProfile]) -> dict[str, User]:
    ids = [w.user_id for w in workers]
    users = db.query(User).filter(User.id.in_(ids)).all()
    return {u.id: u for u in users}


def dashboard_metrics(db: Session, ngo_id: str) -> dict:
    workers = worker_profiles_for_ngo(db, ngo_id)
    wids = [w.id for w in workers]
    if not wids:
        return {
            "workers": 0,
            "open_complaints": 0,
            "open_violations": 0,
            "critical_violations": 0,
            "chat_messages_7d": 0,
            "complaints_by_status": {},
            "complaints_pending": 0,
            "complaints_approved": 0,
            "complaints_resolved": 0,
            "complaints_open_red": 0,
            "violations_resolved": 0,
        }

    open_c = (
        db.query(Complaint)
        .filter(
            Complaint.worker_id.in_(wids),
            Complaint.status.in_(
                [ComplaintStatus.draft, ComplaintStatus.pending_review, ComplaintStatus.approved]
            ),
        )
        .count()
    )
    viols = (
        db.query(Violation)
        .filter(Violation.worker_id.in_(wids), Violation.status != ViolationStatus.resolved)
        .all()
    )
    since = datetime.now(timezone.utc) - timedelta(days=7)
    user_ids = [w.user_id for w in workers]
    chat_7d = (
        db.query(func.count(ChatMessage.id))
        .filter(ChatMessage.user_id.in_(user_ids), ChatMessage.created_at >= since)
        .scalar()
        or 0
    )

    by_status: dict[str, int] = {}
    for row in (
        db.query(Complaint.status, func.count(Complaint.id))
        .filter(Complaint.worker_id.in_(wids))
        .group_by(Complaint.status)
        .all()
    ):
        st = row[0].value if hasattr(row[0], "value") else str(row[0])
        by_status[st] = row[1]

    pending = by_status.get("draft", 0) + by_status.get("pending_review", 0)
    resolved = by_status.get("submitted", 0)
    approved = by_status.get("approved", 0)
    open_red = pending + approved

    return {
        "workers": len(workers),
        "open_complaints": open_c,
        "open_violations": len(viols),
        "critical_violations": sum(1 for v in viols if v.severity in ("critical", "high")),
        "violations_resolved": (
            db.query(Violation)
            .filter(Violation.worker_id.in_(wids), Violation.status == ViolationStatus.resolved)
            .count()
            if wids
            else 0
        ),
        "chat_messages_7d": chat_7d,
        "complaints_by_status": by_status,
        "complaints_pending": pending,
        "complaints_approved": approved,
        "complaints_resolved": resolved,
        "complaints_open_red": open_red,
    }