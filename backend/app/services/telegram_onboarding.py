import re

from sqlalchemy.orm import Session

from app.bots.messages_tg import (
    MSG_GREET_ASK_EMAIL,
    MSG_LOGIN_BAD_EMAIL,
    MSG_NEED_EMAIL_FIRST,
    MSG_OTP_FAIL,
    MSG_OTP_OK,
)
from app.db.models import TelegramLoginPending, User
from app.services import auth as auth_service

_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", re.I)
_OTP_RE = re.compile(r"^\d{6}$")


def _pending(db: Session, telegram_id: str) -> TelegramLoginPending | None:
    return db.get(TelegramLoginPending, telegram_id)


def ensure_greet_pending(db: Session, telegram_id: str) -> None:
    row = _pending(db, telegram_id)
    if not row:
        row = TelegramLoginPending(
            telegram_id=telegram_id,
            email="",
            step="awaiting_email",
        )
        db.add(row)
        db.commit()


def handle_onboarding_text(
    db: Session, telegram_id: str, text: str, *, display_name: str | None
) -> str | None:
    """Return reply text if onboarding consumed the message; None if caller should use linked-user flow."""
    if db.query(User).filter(User.telegram_id == telegram_id).first():
        return None

    row = _pending(db, telegram_id)
    if not row:
        ensure_greet_pending(db, telegram_id)
        return MSG_GREET_ASK_EMAIL

    step = getattr(row, "step", None) or "awaiting_email"

    if step == "awaiting_email":
        email = text.strip().lower()
        if not _EMAIL_RE.match(email):
            return MSG_LOGIN_BAD_EMAIL if "@" in text else MSG_NEED_EMAIL_FIRST
        auth_service.request_magic_link(db, email)
        row.email = email
        row.step = "awaiting_code"
        db.commit()
        return (
            f"ইমেইল `{email}` — ইমেইলে পাঠানো **৬ সংখ্যার কোড** এখানে লিখুন।\n\n"
            f"— Banglish —\nEmail `{email}` — email theke **6 digit code** likhun.\n\n"
            f"— English —\nCheck email for **6-digit code** and send it here."
        )

    if step == "awaiting_code":
        digits = "".join(ch for ch in text if ch.isdigit())
        if not _OTP_RE.match(digits):
            return MSG_OTP_FAIL
        user = auth_service.verify_magic_link(db, row.email, code=digits)
        if not user:
            return MSG_OTP_FAIL
        auth_service._claim_telegram_id(db, user, telegram_id)
        if display_name:
            user.display_name = display_name[:128]
        db.delete(row)
        db.commit()
        auth_service.ensure_worker_profile(db, user)
        return MSG_OTP_OK

    return MSG_GREET_ASK_EMAIL