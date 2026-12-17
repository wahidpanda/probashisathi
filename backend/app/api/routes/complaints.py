from datetime import datetime, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Complaint, ComplaintStatus, User
from app.db.session import get_db
from app.services.auth import ensure_worker_profile
from app.services.complaint_templates import LEGAL_NOTICE_BN, LEGAL_NOTICE_EN, TEMPLATES

router = APIRouter()


class ComplaintUpdate(BaseModel):
    approved: bool


class ComplaintCreate(BaseModel):
    draft_md: str = Field(min_length=20)
    channel: str = "OEP"
    template_key: str | None = None
    evidence_ids: list[str] = Field(default_factory=list)
    submit_for_review: bool = False
    legal_ack: bool = False


class ComplaintPatch(BaseModel):
    draft_md: str | None = None
    channel: str | None = None
    evidence_ids: list[str] | None = None
    submit_for_review: bool = False


def _serialize(c: Complaint) -> dict[str, Any]:
    meta = c.meta or {}
    return {
        "id": c.id,
        "status": c.status.value,
        "channel": c.channel,
        "draft_md": c.draft_md,
        "template_key": meta.get("template_key"),
        "evidence_ids": meta.get("evidence_ids") or [],
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "updated_at": c.updated_at.isoformat() if getattr(c, "updated_at", None) else None,
    }


@router.get("/templates")
def complaint_templates():
    return {
        "legal_notice_bn": LEGAL_NOTICE_BN,
        "legal_notice_en": LEGAL_NOTICE_EN,
        "templates": TEMPLATES,
    }


@router.get("/")
def list_complaints(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    rows = (
        db.query(Complaint)
        .filter(Complaint.worker_id == worker.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    return [_serialize(c) for c in rows]


@router.post("/")
def create_complaint(
    body: ComplaintCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    if not body.legal_ack:
        raise HTTPException(400, "You must acknowledge the legal notice before filing")
    worker = ensure_worker_profile(db, user)
    status = ComplaintStatus.pending_review if body.submit_for_review else ComplaintStatus.draft
    c = Complaint(
        worker_id=worker.id,
        channel=body.channel,
        draft_md=body.draft_md.strip(),
        status=status,
        meta={
            "template_key": body.template_key,
            "evidence_ids": body.evidence_ids,
            "legal_ack_at": datetime.now(timezone.utc).isoformat(),
        },
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return _serialize(c)


@router.patch("/{complaint_id}")
def update_complaint(
    complaint_id: str,
    body: ComplaintPatch,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    worker = ensure_worker_profile(db, user)
    c = db.get(Complaint, complaint_id)
    if not c or c.worker_id != worker.id:
        raise HTTPException(404, "Not found")
    if c.status not in (ComplaintStatus.draft, ComplaintStatus.pending_review):
        raise HTTPException(400, "Cannot edit after NGO review")
    if body.draft_md is not None:
        if len(body.draft_md.strip()) < 20:
            raise HTTPException(400, "Complaint text too short")
        c.draft_md = body.draft_md.strip()
    if body.channel:
        c.channel = body.channel
    meta = dict(c.meta or {})
    if body.evidence_ids is not None:
        meta["evidence_ids"] = body.evidence_ids
    c.meta = meta
    if body.submit_for_review:
        c.status = ComplaintStatus.pending_review
    c.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(c)
    return _serialize(c)


@router.post("/{complaint_id}/approve")
def approve_complaint(
    complaint_id: str,
    body: ComplaintUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    c = db.get(Complaint, complaint_id)
    if not c:
        return {"error": "not found"}
    worker = ensure_worker_profile(db, user)
    if c.worker_id != worker.id:
        return {"error": "forbidden"}
    c.status = ComplaintStatus.approved if body.approved else ComplaintStatus.draft
    c.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"status": c.status.value}