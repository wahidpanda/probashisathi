import logging

from app.agents.state import GraphState
from app.services.agency import agency_report, extract_license
from app.services.fair_cost import (
    assess,
    build_reply,
    build_unknown_country_reply,
    extract_amount_bdt,
    find_country,
    is_female_domestic,
)

logger = logging.getLogger(__name__)


def _agency_lines(lic: str, *, bn: bool) -> list[str]:
    try:
        from app.db.session import SessionLocal

        db = SessionLocal()
        try:
            rep = agency_report(db, lic)
        finally:
            db.close()
    except Exception as e:
        logger.warning("agency lookup failed: %s", e)
        return []
    total = rep["total_complaints"]
    if bn:
        head = f"🏢 এজেন্সি {lic}: ProbashiSathi-তে {total}টি অভিযোগ"
        if total == 0:
            head += " (আমাদের কাছে কোনো রেকর্ড নেই — তবুও BMET-এ লাইসেন্স যাচাই করুন)"
        elif rep["risk"] == "high":
            head += " — ⚠️ সতর্ক থাকুন"
        return [head, ""]
    head = f"🏢 Agency {lic}: {total} complaint(s) on ProbashiSathi"
    if total == 0:
        head += " (no record with us — still verify the licence on BMET)"
    elif rep["risk"] == "high":
        head += " — ⚠️ be careful"
    return [head, ""]


def fair_cost_node(state: GraphState) -> GraphState:
    text = state.get("text") or ""
    bn = (state.get("language") or "bn").startswith("bn")
    country = find_country(text)
    lic = extract_license(text)
    prefix = _agency_lines(lic, bn=bn) if lic else []
    if not country:
        reply = "\n".join(prefix + [build_unknown_country_reply(bn=bn)])
        return {**state, "response_bn": reply, "fair_cost": None}
    result = assess(country, extract_amount_bdt(text), female_domestic=is_female_domestic(text))
    reply = "\n".join(prefix + [build_reply(result, bn=bn)])
    return {**state, "response_bn": reply, "fair_cost": result}
