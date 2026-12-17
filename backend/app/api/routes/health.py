from fastapi import APIRouter, Request
from sqlalchemy import text

router = APIRouter()


@router.get("/health")
def health(request: Request):
    db = bool(getattr(request.app.state, "db_ready", False))
    if not db:
        try:
            from app.db.session import engine

            with engine.connect() as conn:
                conn.execute(text("select 1"))
            db = True
        except Exception:
            db = False
    return {"status": "healthy", "database": "connected" if db else "unavailable"}