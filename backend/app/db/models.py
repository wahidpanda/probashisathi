import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy import JSON
from sqlalchemy.dialects.postgresql import JSONB as _PG_JSONB

JSONB = JSON().with_variant(_PG_JSONB(), "postgresql")
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    worker = "worker"
    family = "family"
    ngo = "ngo"
    admin = "admin"


class ViolationStatus(str, enum.Enum):
    open = "open"
    acknowledged = "acknowledged"
    resolved = "resolved"


class ComplaintStatus(str, enum.Enum):
    draft = "draft"
    pending_review = "pending_review"
    approved = "approved"
    submitted = "submitted"


class NgoOrganization(Base):
    __tablename__ = "ngo_organizations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(255), unique=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    members: Mapped[list["User"]] = relationship(back_populates="ngo_organization")


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    public_uid: Mapped[str | None] = mapped_column(String(16), unique=True, nullable=True, index=True)
    display_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    phone_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    telegram_id: Mapped[str | None] = mapped_column(String(32), unique=True, nullable=True)
    ngo_organization_id: Mapped[str | None] = mapped_column(
        ForeignKey("ngo_organizations.id"), nullable=True, index=True
    )
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.worker)
    language: Mapped[str] = mapped_column(String(8), default="bn")
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    magic_link_token: Mapped[str | None] = mapped_column(String(64), nullable=True)
    magic_link_otp_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    magic_link_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    ngo_organization: Mapped["NgoOrganization | None"] = relationship(back_populates="members")
    worker_profile: Mapped["WorkerProfile | None"] = relationship(back_populates="user")
    audit_logs: Mapped[list["AuditLog"]] = relationship(back_populates="actor")
    chat_messages: Mapped[list["ChatMessage"]] = relationship(back_populates="user")


class WorkerProfile(Base):
    __tablename__ = "workers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True)
    destination_country: Mapped[str | None] = mapped_column(String(64), nullable=True)
    employer_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    agency_license: Mapped[str | None] = mapped_column(String(32), nullable=True)
    departure_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="worker_profile")
    contracts: Mapped[list["Contract"]] = relationship(back_populates="worker")
    checkins: Mapped[list["CheckIn"]] = relationship(back_populates="worker")
    wage_entries: Mapped[list["WageEntry"]] = relationship(back_populates="worker")
    evidence_files: Mapped[list["EvidenceFile"]] = relationship(back_populates="worker")
    violations: Mapped[list["Violation"]] = relationship(back_populates="worker")
    complaints: Mapped[list["Complaint"]] = relationship(back_populates="worker")


class Contract(Base):
    __tablename__ = "contracts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    file_id: Mapped[str | None] = mapped_column(ForeignKey("evidence_files.id"), nullable=True)
    extracted_fields: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    verified_by_user: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    worker: Mapped[WorkerProfile] = relationship(back_populates="contracts")


class CheckIn(Base):
    __tablename__ = "checkins"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    week: Mapped[int] = mapped_column(Integer)
    paid: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    amount: Mapped[float | None] = mapped_column(nullable=True)
    hours: Mapped[float | None] = mapped_column(nullable=True)
    same_job: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    issues: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    raw_transcript_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    worker: Mapped[WorkerProfile] = relationship(back_populates="checkins")


class WageEntry(Base):
    __tablename__ = "wage_entries"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    period: Mapped[str] = mapped_column(String(32))
    expected: Mapped[float] = mapped_column()
    received: Mapped[float] = mapped_column()
    source_file_id: Mapped[str | None] = mapped_column(ForeignKey("evidence_files.id"), nullable=True)

    worker: Mapped[WorkerProfile] = relationship(back_populates="wage_entries")


class EvidenceFile(Base):
    __tablename__ = "evidence_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    file_type: Mapped[str] = mapped_column(String(32))
    storage_key: Mapped[str] = mapped_column(String(512))
    sha256: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    worker: Mapped[WorkerProfile] = relationship(back_populates="evidence_files")


class Violation(Base):
    __tablename__ = "violations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    rule_id: Mapped[str] = mapped_column(String(64))
    rule_version: Mapped[str] = mapped_column(String(16))
    severity: Mapped[str] = mapped_column(String(16))
    evidence_refs: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    status: Mapped[ViolationStatus] = mapped_column(Enum(ViolationStatus), default=ViolationStatus.open)

    worker: Mapped[WorkerProfile] = relationship(back_populates="violations")


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(ForeignKey("workers.id"))
    channel: Mapped[str] = mapped_column(String(32))
    draft_md: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[ComplaintStatus] = mapped_column(Enum(ComplaintStatus), default=ComplaintStatus.draft)
    reviewer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    deadlines: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    ngo_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    action_log: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    meta: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    worker: Mapped[WorkerProfile] = relationship(back_populates="complaints")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    action: Mapped[str] = mapped_column(String(64))
    target: Mapped[str] = mapped_column(String(128))
    meta: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    actor: Mapped[User | None] = relationship(back_populates="audit_logs")


class TelegramLinkCode(Base):
    __tablename__ = "telegram_link_codes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    code: Mapped[str] = mapped_column(String(12), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class TelegramLoginPending(Base):
    """Telegram onboarding: email → OTP (or UID legacy) before chat unlock."""

    __tablename__ = "telegram_login_pending"

    telegram_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), default="")
    step: Mapped[str] = mapped_column(String(32), default="awaiting_email")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    role: Mapped[str] = mapped_column(String(16))
    content: Mapped[str] = mapped_column(Text)
    channel: Mapped[str] = mapped_column(String(16), default="web")
    meta: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    user: Mapped[User] = relationship(back_populates="chat_messages")


class UserAgentState(Base):
    __tablename__ = "user_agent_state"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    session_json: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)