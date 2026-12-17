from typing import Annotated, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.graph import run_agent
from app.api.deps import get_current_user
from app.db.models import CheckIn, Complaint, ComplaintStatus, User, Violation, ViolationStatus
from app.db.session import get_db
from app.services.auth import ensure_worker_profile

router = APIRouter()


class ChatRequest(BaseModel):
    text: str | None = None
    audio_b64: str | None = None
    image_b64: str | None = None
    intent: str | None = None
    session: dict[str, Any] | None = None


class ChatResponse(BaseModel):
    response_bn: str
    response_audio_b64: str | None = None
    violations: list[dict] | None = None
    extracted: dict | None = None
    interrupt: str | None = None
    complaint_draft: str | None = None
    session: dict[str, Any] | None = None
    needs_human: bool = False
    law_references: list[dict] | None = None


@router.post("", response_model=ChatResponse)
def chat(
    body: ChatRequest,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    worker = ensure_worker_profile(db, user)
    state = {
        "user_id": user.id,
        "worker_id": worker.id,
        "channel": "web",
        "language": user.language,
        "text": body.text,
        "audio_b64": body.audio_b64,
        "image_b64": body.image_b64,
        "intent": body.intent,
        **(body.session or {}),
    }
    out = run_agent(state)

    if out.get("checkin_partial") and out.get("interrupt") == "" and len(out.get("checkin_partial", {})) >= 4:
        ci = CheckIn(
            worker_id=worker.id,
            week=db.query(CheckIn).filter(CheckIn.worker_id == worker.id).count() + 1,
            paid=out["checkin_partial"].get("paid"),
            amount=out["checkin_partial"].get("amount"),
            hours=out["checkin_partial"].get("hours"),
            same_job=out["checkin_partial"].get("same_job"),
            issues=out.get("violations"),
        )
        db.add(ci)

    for v in out.get("violations") or []:
        if v.get("passed") is False or v.get("severity") in {"high", "critical"}:
            db.add(
                Violation(
                    worker_id=worker.id,
                    rule_id=v.get("rule_id", "unknown"),
                    rule_version=v.get("version", "2026.01.1"),
                    severity=v.get("severity", "medium"),
                    evidence_refs=v,
                    status=ViolationStatus.open,
                )
            )

    if out.get("complaint_draft"):
        db.add(
            Complaint(
                worker_id=worker.id,
                channel="OEP",
                draft_md=out["complaint_draft"],
                status=ComplaintStatus.pending_review,
                deadlines=out.get("deadlines"),
            )
        )
    db.commit()

    session_out = {
        "checkin_partial": out.get("checkin_partial"),
        "checkin_step": out.get("checkin_step"),
        "extracted": out.get("extracted"),
        "interrupt": out.get("interrupt"),
    }

    return ChatResponse(
        response_bn=out.get("response_bn") or "আমি সাহায্য করতে প্রস্তুত। চুক্তি/চেক-ইন/জরুরি লিখুন।",
        response_audio_b64=out.get("response_audio_b64"),
        violations=out.get("violations"),
        extracted=out.get("extracted"),
        interrupt=out.get("interrupt"),
        complaint_draft=out.get("complaint_draft"),
        session=session_out,
        needs_human=bool(out.get("needs_human")),
        law_references=out.get("law_references"),
    )