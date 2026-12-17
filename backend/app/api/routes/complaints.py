from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Complaint, ComplaintStatus, User
from app.db.session import get_db
from app.services.auth import ensure_worker_profile

router = APIRouter()


class ComplaintUpdate(BaseModel):
    approved: bool


@router.get("/")
def list_complaints(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    rows = db.query(Complaint).filter(Complaint.worker_id == worker.id).all()
    return [{"id": c.id, "status": c.status.value, "channel": c.channel, "draft_md": c.draft_md} for c in rows]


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
    db.commit()
    return {"status": c.status.value}