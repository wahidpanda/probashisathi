from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.models import Complaint, ComplaintStatus, User, UserRole, Violation, ViolationStatus, WorkerProfile
from app.db.session import get_db
from app.services.auth import log_audit

router = APIRouter()


class ComplaintReview(BaseModel):
    draft_md: str | None = None
    approve: bool = False


@router.get("/cases")
def ngo_cases(
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    workers = db.query(WorkerProfile).all()
    out = []
    for w in workers:
        viols = (
            db.query(Violation)
            .filter(Violation.worker_id == w.id, Violation.status != ViolationStatus.resolved)
            .all()
        )
        severity = max((v.severity for v in viols), default="info")
        out.append({"worker_id": w.id, "destination": w.destination_country, "severity": severity, "open_violations": len(viols)})
    out.sort(key=lambda x: {"critical": 0, "high": 1, "medium": 2}.get(x["severity"], 9))
    return out


@router.get("/cases/{worker_id}")
def ngo_case_detail(
    worker_id: str,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    log_audit(db, user.id, "view_case", worker_id)
    viols = db.query(Violation).filter(Violation.worker_id == worker_id).all()
    complaints = db.query(Complaint).filter(Complaint.worker_id == worker_id).all()
    return {
        "violations": [{"rule_id": v.rule_id, "severity": v.severity} for v in viols],
        "complaints": [{"id": c.id, "status": c.status.value, "draft_md": c.draft_md} for c in complaints],
    }


@router.post("/complaints/{complaint_id}/review")
def review_complaint(
    complaint_id: str,
    body: ComplaintReview,
    user: Annotated[User, Depends(require_roles(UserRole.ngo, UserRole.admin))],
    db: Annotated[Session, Depends(get_db)],
):
    c = db.get(Complaint, complaint_id)
    if not c:
        return {"error": "not found"}
    if body.draft_md is not None:
        c.draft_md = body.draft_md
    if body.approve:
        c.status = ComplaintStatus.approved
        c.reviewer_id = user.id
    db.commit()
    log_audit(db, user.id, "review_complaint", complaint_id)
    return {"status": c.status.value}