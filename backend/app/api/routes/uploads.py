import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Contract, EvidenceFile, User
from app.db.session import get_db
from app.media.ocr import extract_offer_fields
from app.services.auth import ensure_worker_profile
from app.services.crypto import sha256_hex
from app.services.storage import upload_encrypted

router = APIRouter()


@router.post("/evidence")
async def upload_evidence(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    file: UploadFile = File(...),
    file_type: str = "document",
):
    worker = ensure_worker_profile(db, user)
    data = await file.read()
    key = f"{worker.id}/{uuid.uuid4()}-{file.filename}"
    upload_encrypted(key, data, file.content_type or "application/octet-stream")
    ev = EvidenceFile(
        worker_id=worker.id,
        file_type=file_type,
        storage_key=key,
        sha256=sha256_hex(data),
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return {"id": ev.id, "sha256": ev.sha256}


@router.post("/contract")
async def upload_contract(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    file: UploadFile = File(...),
):
    worker = ensure_worker_profile(db, user)
    data = await file.read()
    key = f"{worker.id}/contracts/{uuid.uuid4()}-{file.filename}"
    upload_encrypted(key, data, file.content_type or "application/octet-stream")
    ev = EvidenceFile(worker_id=worker.id, file_type="contract", storage_key=key, sha256=sha256_hex(data))
    db.add(ev)
    db.flush()
    extracted = extract_offer_fields(data, file.content_type or "image/jpeg")
    contract = Contract(worker_id=worker.id, file_id=ev.id, extracted_fields=extracted)
    db.add(contract)
    db.commit()
    return {"evidence_id": ev.id, "contract_id": contract.id, "extracted": extracted}