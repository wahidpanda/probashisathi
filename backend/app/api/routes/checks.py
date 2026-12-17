from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.services.agency import agency_report
from app.services.fair_cost import assess, get_country, list_countries, load_costs

router = APIRouter()


class FairCostRequest(BaseModel):
    country: str
    amount_bdt: int | None = Field(default=None, ge=0, le=100_000_000)
    female_domestic: bool = False


@router.get("/costs")
def migration_costs():
    data = load_costs()
    return {
        "version": data["version"],
        "notes_bn": data["notes_bn"],
        "notes_en": data["notes_en"],
        "sources": data["sources"],
        "countries": [
            {k: c.get(k) for k in ("code", "name_en", "name_bn", "max_bdt", "order", "sources", "special_bn", "special_en")}
            for c in list_countries()
        ],
    }


@router.post("/fair-cost")
def fair_cost(body: FairCostRequest):
    country = get_country(body.country)
    if not country:
        raise HTTPException(404, "No government cost on record for this country")
    return assess(country, body.amount_bdt, female_domestic=body.female_domestic)


@router.get("/agency")
def agency_check(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    q: str = Query(min_length=2, max_length=120),
):
    return agency_report(db, q.strip())
