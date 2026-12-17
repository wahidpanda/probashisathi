"""Persist chat turns and agent session per user (web + Telegram)."""

from typing import Any

from sqlalchemy.orm import Session

from app.db.models import ChatMessage, User, UserAgentState, WorkerProfile
from app.db.models import CheckIn, Complaint, ComplaintStatus, Violation, ViolationStatus


def append_messages(
    db: Session,
    user_id: str,
    *,
    user_text: str | None,
    assistant_text: str,
    channel: str,
    law_references: list[dict] | None = None,
) -> None:
    if user_text and user_text.strip():
        db.add(
            ChatMessage(
                user_id=user_id,
                role="user",
                content=user_text.strip(),
                channel=channel,
            )
        )
    meta = {"law_references": law_references} if law_references else None
    db.add(
        ChatMessage(
            user_id=user_id,
            role="assistant",
            content=assistant_text,
            channel=channel,
            meta=meta,
        )
    )


def list_messages(db: Session, user_id: str, *, limit: int = 80) -> list[ChatMessage]:
    limit = min(max(limit, 1), 200)
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
        .all()[::-1]
    )


def load_agent_session(db: Session, user_id: str) -> dict[str, Any]:
    row = db.get(UserAgentState, user_id)
    if not row or not row.session_json:
        return {}
    return dict(row.session_json)


def save_agent_session(db: Session, user_id: str, session: dict[str, Any]) -> None:
    row = db.get(UserAgentState, user_id)
    if not row:
        row = UserAgentState(user_id=user_id, session_json=session)
        db.add(row)
    else:
        row.session_json = session
    from datetime import datetime, timezone

    row.updated_at = datetime.now(timezone.utc)


def apply_agent_side_effects(db: Session, worker: WorkerProfile, out: dict[str, Any]) -> None:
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
        from datetime import datetime, timezone

        from app.services.agency import extract_license

        db.add(
            Complaint(
                worker_id=worker.id,
                channel="OEP",
                draft_md=out["complaint_draft"],
                status=ComplaintStatus.pending_review,
                deadlines=out.get("deadlines"),
                meta={
                    "source": "chat",
                    "agency_license": extract_license(out["complaint_draft"]),
                    "sent_for_review_at": datetime.now(timezone.utc).isoformat(),
                },
            )
        )


def session_from_agent_out(out: dict[str, Any]) -> dict[str, Any]:
    return {
        "checkin_partial": out.get("checkin_partial"),
        "checkin_step": out.get("checkin_step"),
        "extracted": out.get("extracted"),
        "interrupt": out.get("interrupt"),
    }