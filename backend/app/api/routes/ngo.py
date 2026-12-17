from datetime import datetime, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.models import (
    AuditLog,
    ChatMessage,
    Complaint,
    ComplaintStatus,
    EvidenceFile,
    User,
    UserRole,
    Violation,
    ViolationStatus,
    WorkerProfile,
)
from app.db.session import get_db
from app.services.agency import complaint_agency, top_agencies
from app.services.auth import log_audit
from app.services.followup import build_complaint_pack, draft_followup_letter, followup_state
from app.services.ngo_scope import (
    dashboard_metrics,
    ngo_id_for_staff,
    worker_profiles_for_ngo,
    worker_user_map,
)

router = APIRouter()


def _resolve_ngo_id(user: User) -> str | None:
    if user.role == UserRole.admin:
        return user.ngo_organization_id
    return ngo_id_for_staff(user)


def _require_ngo_scope(user: User) -> str:
    ngo_id = _resolve_ngo_id(user)
    if not ngo_id:
        raise HTTPException(400, "NGO account is not linked to an organization")
    return ngo_id


class ComplaintAction(BaseModel):
    approve: bool = False
    submit: bool = False
    draft_md: str | None = None
    note: str | None = None


class FollowupLetterBody(BaseModel):
    lang: str = "bn"


class ViolationAction(BaseModel):
    status: str
    note: str | None = None


@router.get("/dashboard")
def ngo_dashboard(
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    metrics = dashboard_metrics(db, ngo_id)
    staff_ids = [
        uid
        for (uid,) in db.query(User.id)
        .filter(User.ngo_organization_id == ngo_id, User.role.in_([UserRole.ngo, UserRole.admin]))
        .all()
    ]
    recent_logs = (
        db.query(AuditLog)
        .filter(AuditLog.actor_id.in_(staff_ids))
        .order_by(AuditLog.created_at.desc())
        .limit(15)
        .all()
        if staff_ids
        else []
    )
    workers = worker_profiles_for_ngo(db, ngo_id)
    wids = [w.id for w in workers]
    complaints = db.query(Complaint).filter(Complaint.worker_id.in_(wids)).all() if wids else []
    states = [followup_state(c) for c in complaints]
    metrics["followups_overdue"] = sum(1 for s in states if s["overdue"] and s["stage"] != "draft")
    metrics["followups_due_7d"] = sum(1 for s in states if not s["overdue"] and s["days_left"] <= 7 and s["stage"] != "draft")
    return {
        "ngo_id": ngo_id,
        "metrics": metrics,
        "recent_activity": [
            {
                "action": a.action,
                "target": a.target,
                "created_at": a.created_at.isoformat(),
            }
            for a in recent_logs
        ],
    }


@router.get("/cases")
def ngo_cases(
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    workers = worker_profiles_for_ngo(db, ngo_id)
    users = worker_user_map(db, workers)
    out = []
    for w in workers:
        u = users.get(w.user_id)
        viols = (
            db.query(Violation)
            .filter(Violation.worker_id == w.id, Violation.status != ViolationStatus.resolved)
            .all()
        )
        severity = max((v.severity for v in viols), default="info")
        complaints_open = (
            db.query(Complaint)
            .filter(
                Complaint.worker_id == w.id,
                Complaint.status.in_(
                    [ComplaintStatus.draft, ComplaintStatus.pending_review, ComplaintStatus.approved]
                ),
            )
            .count()
        )
        uploads = db.query(EvidenceFile).filter(EvidenceFile.worker_id == w.id).count()
        out.append(
            {
                "worker_id": w.id,
                "user_id": w.user_id,
                "public_uid": u.public_uid if u else None,
                "display_name": u.display_name if u else None,
                "email_masked": _mask_email(u.email) if u and u.email else None,
                "destination": w.destination_country,
                "severity": severity,
                "open_violations": len(viols),
                "open_complaints": complaints_open,
                "uploads": uploads,
                "telegram_linked": bool(u and u.telegram_id),
            }
        )
    out.sort(key=lambda x: {"critical": 0, "high": 1, "medium": 2}.get(x["severity"], 9))
    return out


@router.get("/complaints")
def ngo_complaints(
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    workers = worker_profiles_for_ngo(db, ngo_id)
    wids = [w.id for w in workers]
    users = worker_user_map(db, workers)
    by_worker = {w.id: w for w in workers}
    if not wids:
        return []
    rows = (
        db.query(Complaint)
        .filter(Complaint.worker_id.in_(wids))
        .order_by(Complaint.created_at.desc())
        .limit(100)
        .all()
    )
    cards = []
    for c in rows:
        w = by_worker.get(c.worker_id)
        u = users.get(w.user_id) if w else None
        preview = (c.draft_md or "")[:280]
        lic, agency_name = complaint_agency(c)
        cards.append(
            {
                "id": c.id,
                "worker_id": c.worker_id,
                "public_uid": u.public_uid if u else None,
                "display_name": u.display_name if u else None,
                "status": c.status.value,
                "channel": c.channel,
                "preview": preview,
                "ngo_notes": c.ngo_notes,
                "agency_name": agency_name,
                "agency_license": lic,
                "followup": followup_state(c),
                "created_at": c.created_at.isoformat(),
                "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            }
        )
    return cards


@router.get("/cases/{worker_id}")
def ngo_case_detail(
    worker_id: str,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    wp = db.get(WorkerProfile, worker_id)
    if not wp:
        raise HTTPException(404, "Worker not found")
    wuser = db.get(User, wp.user_id)
    if not wuser or wuser.ngo_organization_id != ngo_id:
        raise HTTPException(404, "Worker not in your NGO")

    log_audit(db, user.id, "view_case", worker_id)
    viols = db.query(Violation).filter(Violation.worker_id == worker_id).all()
    complaints = db.query(Complaint).filter(Complaint.worker_id == worker_id).all()
    uploads = db.query(EvidenceFile).filter(EvidenceFile.worker_id == worker_id).all()
    chat_count = db.query(func.count(ChatMessage.id)).filter(ChatMessage.user_id == wp.user_id).scalar() or 0
    recent_chat = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == wp.user_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(10)
        .all()
    )[::-1]

    return {
        "worker": {
            "id": wp.id,
            "public_uid": wuser.public_uid,
            "email_masked": _mask_email(wuser.email),
            "display_name": wuser.display_name,
            "destination": wp.destination_country,
            "telegram_linked": bool(wuser.telegram_id),
        },
        "violations": [
            {"id": v.id, "rule_id": v.rule_id, "severity": v.severity, "status": v.status.value}
            for v in viols
        ],
        "complaints": [
            {
                "id": c.id,
                "status": c.status.value,
                "draft_md": c.draft_md,
                "ngo_notes": c.ngo_notes,
                "action_log": c.action_log,
                "agency_name": complaint_agency(c)[1],
                "agency_license": complaint_agency(c)[0],
                "followup": followup_state(c),
                "latest_followup_letter": ((c.meta or {}).get("followup_letters") or [None])[-1],
                "created_at": c.created_at.isoformat(),
            }
            for c in complaints
        ],
        "uploads": [{"id": e.id, "file_type": e.file_type, "created_at": e.created_at.isoformat()} for e in uploads],
        "chat_summary": {"total_messages": chat_count},
        "recent_chat": [
            {"role": m.role, "content": m.content[:500], "channel": m.channel, "at": m.created_at.isoformat()}
            for m in recent_chat
        ],
    }


def _ngo_complaint(db: Session, user: User, complaint_id: str) -> Complaint:
    ngo_id = _require_ngo_scope(user)
    c = db.get(Complaint, complaint_id)
    if not c:
        raise HTTPException(404, "Complaint not found")
    wp = db.get(WorkerProfile, c.worker_id)
    wuser = db.get(User, wp.user_id) if wp else None
    if not wuser or wuser.ngo_organization_id != ngo_id:
        raise HTTPException(403, "Complaint not in your NGO")
    return c


@router.get("/agencies")
def ngo_agencies(
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    return {"agencies": top_agencies(db, ngo_id=ngo_id)}


@router.post("/complaints/{complaint_id}/followup-letter")
def ngo_followup_letter(
    complaint_id: str,
    body: FollowupLetterBody,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    c = _ngo_complaint(db, user, complaint_id)
    out = draft_followup_letter(db, c, bn=body.lang != "en")
    log_audit(db, user.id, "followup_letter", complaint_id)
    return out


@router.get("/complaints/{complaint_id}/pack")
def ngo_complaint_pack(
    complaint_id: str,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    c = _ngo_complaint(db, user, complaint_id)
    log_audit(db, user.id, "download_pack", complaint_id)
    return Response(
        content=build_complaint_pack(db, c),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="complaint-{c.id[:8]}.zip"'},
    )


@router.post("/complaints/{complaint_id}/review")
def review_complaint(
    complaint_id: str,
    body: ComplaintAction,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    c = _ngo_complaint(db, user, complaint_id)

    log = list(c.action_log or [])
    if body.draft_md is not None:
        c.draft_md = body.draft_md
        log.append(_log_entry(user.id, "edit_draft", body.note))
    if body.note:
        c.ngo_notes = body.note
    if body.approve:
        c.status = ComplaintStatus.approved
        c.reviewer_id = user.id
        log.append(_log_entry(user.id, "approved", body.note))
    if body.submit:
        c.status = ComplaintStatus.submitted
        c.reviewer_id = user.id
        log.append(_log_entry(user.id, "submitted", body.note))
    c.action_log = log
    c.updated_at = datetime.now(timezone.utc)
    db.commit()
    log_audit(db, user.id, "review_complaint", complaint_id)
    return {"status": c.status.value}


@router.post("/violations/{violation_id}/action")
def violation_action(
    violation_id: str,
    body: ViolationAction,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    ngo_id = _require_ngo_scope(user)
    v = db.get(Violation, violation_id)
    if not v:
        raise HTTPException(404, "Not found")
    wp = db.get(WorkerProfile, v.worker_id)
    wuser = db.get(User, wp.user_id) if wp else None
    if not wuser or wuser.ngo_organization_id != ngo_id:
        raise HTTPException(403, "Forbidden")
    try:
        v.status = ViolationStatus(body.status)
    except ValueError as e:
        raise HTTPException(400, "Invalid status") from e
    db.commit()
    log_audit(db, user.id, "violation_action", violation_id, {"status": body.status, "note": body.note})
    return {"status": v.status.value}


def _mask_email(email: str | None) -> str | None:
    if not email or "@" not in email:
        return email
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        return f"*@{domain}"
    return f"{local[0]}***{local[-1]}@{domain}"


def _log_entry(actor_id: str, action: str, note: str | None) -> dict[str, Any]:
    return {
        "at": datetime.now(timezone.utc).isoformat(),
        "actor_id": actor_id,
        "action": action,
        "note": note,
    }