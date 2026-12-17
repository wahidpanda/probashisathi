from sqlalchemy.orm import Session

from app.db.models import (
    AuditLog,
    ChatMessage,
    CheckIn,
    Complaint,
    Contract,
    EvidenceFile,
    TelegramLinkCode,
    TelegramLoginPending,
    User,
    UserAgentState,
    Violation,
    WageEntry,
    WorkerProfile,
)
from app.services.auth import log_audit


def delete_user_account(db: Session, user: User) -> None:
    log_audit(db, user.id, "account_delete", user.email or user.id)
    uid = user.id
    tid = user.telegram_id

    db.query(AuditLog).filter(AuditLog.actor_id == uid).delete()
    db.query(ChatMessage).filter(ChatMessage.user_id == uid).delete()
    db.query(UserAgentState).filter(UserAgentState.user_id == uid).delete()
    db.query(TelegramLinkCode).filter(TelegramLinkCode.user_id == uid).delete()
    if tid:
        db.query(TelegramLoginPending).filter(TelegramLoginPending.telegram_id == tid).delete()

    wp: WorkerProfile | None = user.worker_profile
    if wp:
        wid = wp.id
        db.query(CheckIn).filter(CheckIn.worker_id == wid).delete()
        db.query(WageEntry).filter(WageEntry.worker_id == wid).delete()
        db.query(Violation).filter(Violation.worker_id == wid).delete()
        db.query(Complaint).filter(Complaint.worker_id == wid).delete()
        db.query(EvidenceFile).filter(EvidenceFile.worker_id == wid).delete()
        db.query(Contract).filter(Contract.worker_id == wid).delete()
        db.delete(wp)

    db.delete(user)
    db.commit()