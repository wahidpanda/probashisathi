from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.graph import run_agent
from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.services.auth import ensure_worker_profile
from app.services.chat_persist import (
    append_messages,
    apply_agent_side_effects,
    list_messages,
    load_agent_session,
    save_agent_session,
    session_from_agent_out,
)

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
    fair_cost: dict | None = None


class HistoryMessage(BaseModel):
    role: str
    content: str
    channel: str
    created_at: str
    law_references: list[dict] | None = None


class ChatHistoryResponse(BaseModel):
    messages: list[HistoryMessage]
    session: dict[str, Any] | None = None


@router.get("/history", response_model=ChatHistoryResponse)
def chat_history(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(80, ge=1, le=200),
):
    rows = list_messages(db, user.id, limit=limit)
    session = load_agent_session(db, user.id) or None
    return ChatHistoryResponse(
        messages=[
            HistoryMessage(
                role=m.role,
                content=m.content,
                channel=m.channel,
                created_at=m.created_at.isoformat(),
                law_references=(m.meta or {}).get("law_references") if m.meta else None,
            )
            for m in rows
        ],
        session=session,
    )


@router.post("", response_model=ChatResponse)
def chat(
    body: ChatRequest,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    worker = ensure_worker_profile(db, user)
    persisted = load_agent_session(db, user.id)
    merged_session = {**persisted, **(body.session or {})}
    state = {
        "user_id": user.id,
        "worker_id": worker.id,
        "channel": "web",
        "language": user.language,
        "text": body.text,
        "audio_b64": body.audio_b64,
        "image_b64": body.image_b64,
        "intent": body.intent,
        **merged_session,
    }
    out = run_agent(state)
    apply_agent_side_effects(db, worker, out)
    session_out = session_from_agent_out(out)
    save_agent_session(db, user.id, session_out)

    reply = out.get("response_bn") or "আমি সাহায্য করতে প্রস্তুত। চুক্তি/চেক-ইন/জরুরি লিখুন।"
    append_messages(
        db,
        user.id,
        user_text=body.text,
        assistant_text=reply,
        channel="web",
        law_references=out.get("law_references"),
    )
    db.commit()

    return ChatResponse(
        response_bn=reply,
        response_audio_b64=out.get("response_audio_b64"),
        violations=out.get("violations"),
        extracted=out.get("extracted"),
        interrupt=out.get("interrupt"),
        complaint_draft=out.get("complaint_draft"),
        session=session_out,
        needs_human=bool(out.get("needs_human")),
        law_references=out.get("law_references"),
        fair_cost=out.get("fair_cost"),
    )