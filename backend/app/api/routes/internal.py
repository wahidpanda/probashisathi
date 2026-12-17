import hmac
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.session import get_db
from app.services.followup import run_followups

router = APIRouter()


def _require_cron_secret(x_cron_secret: Annotated[str | None, Header()] = None) -> None:
    expected = get_settings().cron_secret
    if not expected or not x_cron_secret or not hmac.compare_digest(expected, x_cron_secret):
        raise HTTPException(403, "Forbidden")


@router.post("/followups/run", dependencies=[Depends(_require_cron_secret)])
def followups_run(db: Annotated[Session, Depends(get_db)]):
    return run_followups(db)
