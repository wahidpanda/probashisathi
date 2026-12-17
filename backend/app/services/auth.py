import re
import secrets
from datetime import datetime, timedelta, timezone


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)

from jose import jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import NgoOrganization, TelegramLinkCode, TelegramLoginPending, User, UserRole, WorkerProfile
from app.services.ngo_seed import slugify
from app.services.crypto import random_token, sha256_hex

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
settings = get_settings()
_UID_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
_PUBLIC_UID_RE = re.compile(r"^PS-[23456789A-Z]{6}$")


def normalize_public_uid(raw: str) -> str:
    s = raw.strip().upper().replace(" ", "")
    if s.startswith("PS") and not s.startswith("PS-"):
        s = "PS-" + s[2:]
    return s


def ensure_public_uid(db: Session, user: User) -> str:
    if user.public_uid:
        return user.public_uid
    for _ in range(32):
        code = "PS-" + "".join(secrets.choice(_UID_ALPHABET) for _ in range(6))
        if not db.query(User).filter(User.public_uid == code).first():
            user.public_uid = code
            db.commit()
            db.refresh(user)
            return code
    raise RuntimeError("Could not allocate public_uid")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)


def create_access_token(user_id: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.jwt_expire_minutes)
    return jwt.encode(
        {"sub": user_id, "exp": expire},
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )


def ensure_worker_profile(db: Session, user: User) -> WorkerProfile:
    if user.worker_profile:
        return user.worker_profile
    wp = WorkerProfile(user_id=user.id)
    db.add(wp)
    db.commit()
    db.refresh(wp)
    return wp


def _login_expired(user: User) -> bool:
    if not user.magic_link_expires_at:
        return True
    exp = user.magic_link_expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    return exp < _utcnow()


def _clear_login_challenge(user: User) -> None:
    user.magic_link_token = None
    user.magic_link_otp_hash = None
    user.magic_link_expires_at = None


def request_magic_link(db: Session, email: str) -> dict[str, str | int]:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(email=email, role=UserRole.worker)
        db.add(user)
    token = random_token(24)
    code = f"{secrets.randbelow(900_000) + 100_000:d}"
    expires = _utcnow() + timedelta(minutes=settings.magic_link_expire_minutes)
    user.magic_link_token = sha256_hex(token.encode())
    user.magic_link_otp_hash = sha256_hex(code.encode())
    user.magic_link_expires_at = expires
    db.commit()
    url = f"{settings.frontend_url}/auth/verify?token={token}&email={email}"
    return {
        "magic_link": url,
        "login_code": code,
        "expires_in_minutes": settings.magic_link_expire_minutes,
    }


def verify_magic_link(db: Session, email: str, *, token: str | None = None, code: str | None = None) -> User | None:
    user = db.query(User).filter(User.email == email).first()
    if not user or _login_expired(user):
        return None
    ok = False
    if token and user.magic_link_token and user.magic_link_token == sha256_hex(token.encode()):
        ok = True
    elif code:
        digits = "".join(ch for ch in code if ch.isdigit())
        if len(digits) == 6 and user.magic_link_otp_hash and user.magic_link_otp_hash == sha256_hex(digits.encode()):
            ok = True
    if not ok:
        return None
    _clear_login_challenge(user)
    if not user.consent_at:
        user.consent_at = _utcnow()
    ensure_public_uid(db, user)
    db.commit()
    ensure_worker_profile(db, user)
    return user


def register_ngo(db: Session, email: str, password: str) -> User:
    user = User(email=email, role=UserRole.ngo, password_hash=hash_password(password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def register_ngo_organization(
    db: Session, *, organization_name: str, email: str, password: str, description: str | None = None
) -> tuple[NgoOrganization, User]:
    slug = slugify(organization_name)
    if db.query(NgoOrganization).filter(NgoOrganization.slug == slug).first():
        base = slug
        slug = f"{base}-{secrets.randbelow(9999):04d}"
    org = NgoOrganization(
        name=organization_name.strip(),
        slug=slug,
        description=description,
        contact_email=email.strip().lower(),
        active=True,
    )
    db.add(org)
    db.flush()
    user = User(
        email=email.strip().lower(),
        role=UserRole.ngo,
        password_hash=hash_password(password),
        ngo_organization_id=org.id,
        consent_at=_utcnow(),
    )
    db.add(user)
    db.commit()
    db.refresh(org)
    db.refresh(user)
    return org, user


def assign_worker_ngo(db: Session, user: User, ngo_id: str) -> User:
    if user.role != UserRole.worker:
        raise ValueError("Only workers select an NGO")
    org = db.get(NgoOrganization, ngo_id)
    if not org or not org.active:
        raise ValueError("NGO not found")
    user.ngo_organization_id = ngo_id
    db.commit()
    db.refresh(user)
    ensure_worker_profile(db, user)
    return user


def login_ngo(db: Session, email: str, password: str) -> User | None:
    user = db.query(User).filter(User.email == email, User.role == UserRole.ngo).first()
    if not user or not user.password_hash or not verify_password(password, user.password_hash):
        return None
    return user


def create_telegram_link_code(db: Session, user: User) -> str:
    code = random_token(6)[:8].upper()
    row = TelegramLinkCode(
        user_id=user.id,
        code=code,
        expires_at=_utcnow() + timedelta(hours=24),
    )
    db.add(row)
    db.commit()
    return code


def _claim_telegram_id(db: Session, user: User, telegram_id: str) -> None:
    """Assign telegram_id; clear any other row first so unique constraint cannot fail on flush."""
    others = db.query(User).filter(User.telegram_id == telegram_id, User.id != user.id).all()
    for other in others:
        other.telegram_id = None
    if others:
        db.flush()
    user.telegram_id = telegram_id


def start_telegram_uid_login(db: Session, telegram_id: str, email: str) -> User | None:
    """Worker must already exist from web login (has public_uid)."""
    email = email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.public_uid or not user.consent_at:
        return None
    row = db.get(TelegramLoginPending, telegram_id)
    if not row:
        row = TelegramLoginPending(telegram_id=telegram_id, email=email, step="awaiting_uid")
        db.add(row)
    else:
        row.email = email
        row.step = "awaiting_uid"
        row.updated_at = _utcnow()
    db.commit()
    return user


def complete_telegram_uid_login(
    db: Session, telegram_id: str, uid_raw: str, *, display_name: str | None = None
) -> User | None:
    pending = db.get(TelegramLoginPending, telegram_id)
    if not pending:
        return None
    uid = normalize_public_uid(uid_raw)
    if not _PUBLIC_UID_RE.match(uid):
        return None
    user = db.query(User).filter(User.email == pending.email, User.public_uid == uid).first()
    if not user:
        return None
    _claim_telegram_id(db, user, telegram_id)
    if display_name:
        user.display_name = display_name[:128]
    db.delete(pending)
    db.commit()
    db.refresh(user)
    ensure_worker_profile(db, user)
    return user


def link_telegram(db: Session, code: str, telegram_id: str) -> User | None:
    row = (
        db.query(TelegramLinkCode)
        .filter(TelegramLinkCode.code == code.upper(), TelegramLinkCode.expires_at > _utcnow())
        .first()
    )
    if not row:
        return None
    user = db.get(User, row.user_id)
    if not user:
        return None
    _claim_telegram_id(db, user, telegram_id)
    db.delete(row)
    db.commit()
    return user


def log_audit(db: Session, actor_id: str | None, action: str, target: str, meta: dict | None = None):
    from app.db.models import AuditLog

    db.add(AuditLog(actor_id=actor_id, action=action, target=target, meta=meta))
    db.commit()