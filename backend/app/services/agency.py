import re
from collections import Counter
from typing import Any

from sqlalchemy.orm import Session

from app.db.models import Complaint, User, WorkerProfile

_BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
_RL_RE = re.compile(r"(?:\bR\.?\s*L\.?|আর\s*\.?\s*এল)\s*[-:#.]?\s*(?:no\.?|নং|নম্বর)?\s*[-:#.]?\s*(\d{1,5})\b", re.I)
_NAME_NOISE = re.compile(r"\b(ltd|limited|pvt|private|co|company|international|intl|overseas|recruiting|agency)\b\.?", re.I)

BMET_VERIFY_URL = "https://www.bmet.gov.bd"


def normalize_license(raw: str | None) -> str | None:
    if not raw:
        return None
    text = raw.translate(_BN_DIGITS)
    m = _RL_RE.search(text)
    if m:
        return f"RL-{int(m.group(1))}"
    digits = re.fullmatch(r"\s*(\d{1,5})\s*", text)
    if digits:
        return f"RL-{int(digits.group(1))}"
    return None


def extract_license(text: str | None) -> str | None:
    if not text:
        return None
    m = _RL_RE.search(text.translate(_BN_DIGITS))
    return f"RL-{int(m.group(1))}" if m else None


def normalize_name(name: str | None) -> str | None:
    if not name:
        return None
    cleaned = _NAME_NOISE.sub(" ", name.lower())
    cleaned = re.sub(r"[^\w\s]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned or None


def complaint_agency(c: Complaint) -> tuple[str | None, str | None]:
    meta = c.meta or {}
    lic = meta.get("agency_license") or extract_license(c.draft_md)
    return lic, meta.get("agency_name")


def _matches(c: Complaint, lic: str | None, name_key: str | None) -> bool:
    c_lic, c_name = complaint_agency(c)
    if lic and c_lic == lic:
        return True
    if name_key:
        c_key = normalize_name(c_name)
        if c_key and (c_key == name_key or (len(name_key) >= 5 and name_key in c_key)):
            return True
    return False


def _complaints_scope(db: Session, ngo_id: str | None) -> list[Complaint]:
    q = db.query(Complaint)
    if ngo_id:
        q = (
            q.join(WorkerProfile, WorkerProfile.id == Complaint.worker_id)
            .join(User, User.id == WorkerProfile.user_id)
            .filter(User.ngo_organization_id == ngo_id)
        )
    return q.order_by(Complaint.created_at.desc()).limit(5000).all()


def risk_level(total: int) -> str:
    if total == 0:
        return "no_record"
    if total <= 2:
        return "caution"
    return "high"


def agency_report(db: Session, query: str, *, ngo_id: str | None = None) -> dict[str, Any]:
    lic = normalize_license(query)
    name_key = None if lic else normalize_name(query)
    rows = [c for c in _complaints_scope(db, ngo_id) if _matches(c, lic, name_key)]
    by_status = Counter(c.status.value for c in rows)
    by_issue = Counter((c.meta or {}).get("template_key") or "other" for c in rows)
    names = Counter(n for _, n in (complaint_agency(c) for c in rows) if n)
    licenses = Counter(l for l, _ in (complaint_agency(c) for c in rows) if l)
    workers = {c.worker_id for c in rows}
    last = max((c.created_at for c in rows if c.created_at), default=None)
    return {
        "query": query,
        "license": lic or (licenses.most_common(1)[0][0] if licenses else None),
        "names": [n for n, _ in names.most_common(3)],
        "total_complaints": len(rows),
        "affected_workers": len(workers),
        "by_status": dict(by_status),
        "by_issue": dict(by_issue),
        "last_complaint_at": last.isoformat() if last else None,
        "risk": risk_level(len(rows)),
        "verify_url": BMET_VERIFY_URL,
    }


def top_agencies(db: Session, *, ngo_id: str | None = None, limit: int = 8) -> list[dict[str, Any]]:
    groups: dict[str, dict[str, Any]] = {}
    for c in _complaints_scope(db, ngo_id):
        lic, name = complaint_agency(c)
        key = lic or normalize_name(name)
        if not key:
            continue
        g = groups.setdefault(
            key,
            {"key": key, "license": lic, "name": name, "total": 0, "open": 0, "workers": set(), "issues": Counter()},
        )
        g["total"] += 1
        if c.status.value != "submitted":
            g["open"] += 1
        g["workers"].add(c.worker_id)
        g["issues"][(c.meta or {}).get("template_key") or "other"] += 1
        g["license"] = g["license"] or lic
        g["name"] = g["name"] or name
    ranked = sorted(groups.values(), key=lambda g: (g["total"], len(g["workers"])), reverse=True)[:limit]
    return [
        {
            "key": g["key"],
            "license": g["license"],
            "name": g["name"],
            "total": g["total"],
            "open": g["open"],
            "workers": len(g["workers"]),
            "top_issue": g["issues"].most_common(1)[0][0] if g["issues"] else None,
            "risk": risk_level(g["total"]),
        }
        for g in ranked
    ]
