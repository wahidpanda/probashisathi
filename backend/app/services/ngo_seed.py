import re

from sqlalchemy.orm import Session

from app.db.models import NgoOrganization

_DEFAULT_NGOS = [
    (
        "WARBE Development Foundation",
        "warbe",
        "মালয়েশিয়া-ভিত্তিক অভিবাসী কর্মীদের সহায়তা ও অধিকার রক্ষা।",
        "info@warbef.org",
    ),
    (
        "BRAC Migration Programme",
        "brac-migration",
        "বাংলাদেশ থেকে বিদেশে কর্মী প্রস্তুতি ও সুরক্ষা সেবা।",
        "migration@brac.net",
    ),
    (
        "BOMSA",
        "bomsa",
        "সৌদি আরবে বাংলাদেশি কর্মীদের জন্য কল্যাণ ও আইনি সহায়তা।",
        "contact@bomsa.org",
    ),
    (
        "Demo NGO X",
        "demo-ngo-x",
        "ডেমো / টেস্টিং — প্রবাসী সাথী পাইলট অংশীদার।",
        "demo@probashisathi.local",
    ),
]


def slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s[:60] or "ngo"


def seed_ngo_organizations(db: Session) -> None:
    if db.query(NgoOrganization).count() > 0:
        return
    for name, slug, desc, email in _DEFAULT_NGOS:
        db.add(
            NgoOrganization(
                name=name,
                slug=slug,
                description=desc,
                contact_email=email,
                active=True,
            )
        )
    db.commit()