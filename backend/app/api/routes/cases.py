from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import CheckIn, Contract, EvidenceFile, User, Violation, WageEntry
from app.db.session import get_db
from app.services.auth import ensure_worker_profile
from app.services.storage import download_encrypted
import io
import zipfile

router = APIRouter()


@router.get("/me")
def my_case(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    contracts = db.query(Contract).filter(Contract.worker_id == worker.id).all()
    return {
        "worker_id": worker.id,
        "destination": worker.destination_country,
        "agency_license": worker.agency_license,
        "contracts": [{"id": c.id, "extracted": c.extracted_fields, "verified": c.verified_by_user} for c in contracts],
    }


@router.get("/checkins")
def list_checkins(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    rows = db.query(CheckIn).filter(CheckIn.worker_id == worker.id).order_by(CheckIn.week).all()
    return [{"week": r.week, "paid": r.paid, "amount": r.amount, "same_job": r.same_job} for r in rows]


from fastapi import Query


@router.post("/wage")
def add_wage(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    period: str = Query(...),
    expected: float = Query(...),
    received: float = Query(...),
):
    worker = ensure_worker_profile(db, user)
    row = WageEntry(worker_id=worker.id, period=period, expected=expected, received=received)
    db.add(row)
    db.commit()
    return {"ok": True}


@router.get("/wage")
def list_wage(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    rows = db.query(WageEntry).filter(WageEntry.worker_id == worker.id).all()
    return [{"period": r.period, "expected": r.expected, "received": r.received} for r in rows]


@router.get("/evidence/export")
def export_evidence(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    worker = ensure_worker_profile(db, user)
    files = db.query(EvidenceFile).filter(EvidenceFile.worker_id == worker.id).all()
    buf = io.BytesIO()
    manifest = []
    with zipfile.ZipFile(buf, "w") as zf:
        for f in files:
            data = download_encrypted(f.storage_key)
            name = f.storage_key.split("/")[-1]
            zf.writestr(name, data)
            manifest.append({"name": name, "sha256": f.sha256})
        zf.writestr("manifest.json", str(manifest))
    buf.seek(0)
    from fastapi.responses import StreamingResponse

    return StreamingResponse(buf, media_type="application/zip", headers={"Content-Disposition": "attachment; filename=evidence.zip"})