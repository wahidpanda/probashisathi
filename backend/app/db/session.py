import logging
from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.config import get_settings
from app.db.base import Base

logger = logging.getLogger(__name__)
settings = get_settings()

from sqlalchemy.pool import NullPool

_engine_kwargs: dict = {"pool_pre_ping": True}
_url = settings.database_url
if "pooler" in _url:
    _engine_kwargs["poolclass"] = NullPool
    _engine_kwargs["connect_args"] = {"sslmode": "require", "prepare_threshold": None}
elif "supabase.co" in _url:
    _engine_kwargs["connect_args"] = {"sslmode": "require"}

engine = create_engine(_url, **_engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    with engine.connect() as conn:
        try:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            conn.commit()
        except Exception as e:
            conn.rollback()
            logger.warning("pgvector extension skipped (run supabase/setup.sql if needed): %s", e)
    Base.metadata.create_all(bind=engine)
    _ensure_login_columns()


def _ensure_login_columns() -> None:
    stmts = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS magic_link_otp_hash VARCHAR(64)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS magic_link_expires_at TIMESTAMPTZ",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS public_uid VARCHAR(16)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name VARCHAR(128)",
        "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_public_uid ON users (public_uid) WHERE public_uid IS NOT NULL",
        "ALTER TABLE telegram_login_pending ADD COLUMN IF NOT EXISTS step VARCHAR(32) DEFAULT 'awaiting_email'",
    ]
    try:
        with engine.begin() as conn:
            for stmt in stmts:
                conn.execute(text(stmt))
    except Exception as e:
        logger.warning("login column migration skipped: %s", e)
