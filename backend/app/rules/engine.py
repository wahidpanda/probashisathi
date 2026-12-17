from __future__ import annotations

import csv
import json
from dataclasses import dataclass
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
RULES_VERSION = "2026.01.1"


@dataclass
class RuleResult:
    rule_id: str
    version: str
    passed: bool
    severity: str
    explanation_key: str
    source_url: str | None = None
    details: dict | None = None


def _load_json(name: str) -> dict:
    with open(DATA_DIR / name, encoding="utf-8") as f:
        return json.load(f)


def _load_agencies() -> dict[str, dict]:
    path = DATA_DIR / "agencies.csv"
    rows: dict[str, dict] = {}
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            lic = (row.get("license") or "").strip().upper()
            if lic:
                rows[lic] = row
    return rows


def normalize_license(license_no: str | None) -> str | None:
    if not license_no:
        return None
    lic = license_no.strip().upper().replace(" ", "")
    if not lic.startswith("RL-"):
        if lic.startswith("RL"):
            lic = "RL-" + lic[2:].lstrip("-")
    return lic


def check_agency_license(license_no: str | None) -> RuleResult:
    lic = normalize_license(license_no)
    agencies = _load_agencies()
    if not lic:
        return RuleResult(
            "agency_license_missing",
            RULES_VERSION,
            False,
            "high",
            "agency_missing",
            "https://raims.oep.gov.bd/",
        )
    row = agencies.get(lic)
    if not row:
        return RuleResult(
            "agency_not_found",
            RULES_VERSION,
            False,
            "high",
            "agency_invalid",
            "https://raims.oep.gov.bd/",
            {"license": lic},
        )
    if row.get("status", "").lower() != "active":
        return RuleResult(
            "agency_inactive",
            RULES_VERSION,
            False,
            "high",
            "agency_revoked",
            "https://raims.oep.gov.bd/",
            {"license": lic},
        )
    return RuleResult("agency_valid", RULES_VERSION, True, "info", "agency_ok", None)


def check_fee_cap(destination: str | None, fee_asked: float | None, is_female_domestic: bool = False) -> RuleResult:
    caps = _load_json("fee_caps.json")
    if is_female_domestic:
        cap = float(caps.get("female_domestic_cap_bdt", 0))
    else:
        dest = (destination or "DEFAULT").upper()[:3]
        cap = float(caps["caps_bdt"].get(dest, caps["caps_bdt"]["DEFAULT"]))
    if fee_asked is None:
        return RuleResult("fee_unknown", RULES_VERSION, True, "medium", "fee_not_stated", None)
    if fee_asked > cap:
        return RuleResult(
            "fee_over_cap",
            RULES_VERSION,
            False,
            "high",
            "fee_exceeds_legal",
            "https://www.bmet.gov.bd/",
            {"fee_asked": fee_asked, "cap": cap},
        )
    return RuleResult("fee_ok", RULES_VERSION, True, "info", "fee_within_cap", None, {"cap": cap})


def check_visa_type(visa_type: str | None, raw_text: str | None = None) -> RuleResult:
    flags = _load_json("red_flags.json")
    text = f"{visa_type or ''} {raw_text or ''}".lower()
    for kw in flags["visa_type_bad_keywords"]:
        if kw.lower() in text:
            return RuleResult(
                "visa_not_work",
                RULES_VERSION,
                False,
                "critical",
                "visit_or_free_visa",
                "https://www.ilo.org/",
                {"keyword": kw},
            )
    return RuleResult("visa_ok", RULES_VERSION, True, "info", "visa_type_ok", None)


def check_mandatory_clauses(present_clauses: list[str] | None) -> list[RuleResult]:
    cfg = _load_json("clauses.json")
    present = {c.lower() for c in (present_clauses or [])}
    results = []
    for clause in cfg["mandatory_clauses"]:
        if clause.lower() not in present:
            results.append(
                RuleResult(
                    f"clause_missing_{clause}",
                    RULES_VERSION,
                    False,
                    "medium",
                    clause,
                    None,
                )
            )
    if not results:
        results.append(RuleResult("clauses_complete", RULES_VERSION, True, "info", "clauses_ok", None))
    return results


def check_payment_method(payment_method: str | None, raw_text: str | None = None) -> RuleResult:
    flags = _load_json("red_flags.json")
    text = f"{payment_method or ''} {raw_text or ''}".lower()
    for kw in flags["payment_bad_keywords"]:
        if kw.lower() in text:
            return RuleResult(
                "payment_informal",
                RULES_VERSION,
                False,
                "high",
                "personal_wallet_or_cash",
                None,
                {"keyword": kw},
            )
    return RuleResult("payment_ok", RULES_VERSION, True, "info", "payment_ok", None)


def check_passport_terms(raw_text: str | None) -> RuleResult:
    flags = _load_json("red_flags.json")
    text = (raw_text or "").lower()
    for kw in flags["passport_keywords"]:
        if kw.lower() in text:
            return RuleResult(
                "passport_confiscation",
                RULES_VERSION,
                False,
                "critical",
                "passport_held",
                None,
                {"keyword": kw},
            )
    return RuleResult("passport_ok", RULES_VERSION, True, "info", "passport_ok", None)


def check_salary_sanity(salary: float | None, currency: str = "SAR") -> RuleResult:
    flags = _load_json("red_flags.json")
    bench = flags["salary_benchmark_sar_monthly"]
    if salary is None:
        return RuleResult("salary_unknown", RULES_VERSION, True, "low", "salary_not_stated", None)
    if currency.upper() == "SAR" and salary > bench["low"] * bench["suspicious_high_multiplier"]:
        return RuleResult(
            "salary_suspicious_high",
            RULES_VERSION,
            False,
            "high",
            "salary_too_high_trap",
            None,
            {"salary": salary},
        )
    return RuleResult("salary_ok", RULES_VERSION, True, "info", "salary_ok", None)


def check_offer(extracted: dict) -> list[RuleResult]:
    """Run all pre-departure offer checks on extracted contract fields."""
    results: list[RuleResult] = []
    results.append(check_agency_license(extracted.get("license_number")))
    dest = extracted.get("destination") or extracted.get("destination_country")
    fee = extracted.get("fee_asked")
    if isinstance(fee, (int, float)):
        fee_val = float(fee)
    elif isinstance(fee, str) and fee.replace(".", "").isdigit():
        fee_val = float(fee)
    else:
        fee_val = None
    results.append(check_fee_cap(dest, fee_val, extracted.get("is_female_domestic", False)))
    results.append(check_visa_type(extracted.get("visa_type"), extracted.get("_raw_snippet")))
    results.extend(check_mandatory_clauses(extracted.get("clauses_present")))
    results.append(check_payment_method(extracted.get("payment_method"), extracted.get("_raw_snippet")))
    results.append(check_passport_terms(extracted.get("_raw_snippet")))
    sal = extracted.get("salary")
    try:
        sal_f = float(sal) if sal is not None else None
    except (TypeError, ValueError):
        sal_f = None
    results.append(check_salary_sanity(sal_f, extracted.get("salary_currency") or "SAR"))
    return results


def compare_checkin_to_contract(contract: dict, checkin: dict) -> list[RuleResult]:
    results: list[RuleResult] = []
    if checkin.get("same_job") is False:
        results.append(
            RuleResult(
                "job_substitution",
                RULES_VERSION,
                False,
                "critical",
                "different_job_than_contract",
                None,
            )
        )
    if checkin.get("paid") is False:
        results.append(
            RuleResult(
                "wage_unpaid",
                RULES_VERSION,
                False,
                "high",
                "not_paid_this_period",
                None,
            )
        )
    expected = contract.get("salary")
    try:
        expected_f = float(expected) if expected is not None else None
    except (TypeError, ValueError):
        expected_f = None
    received = checkin.get("amount")
    if expected_f and received is not None and float(received) < expected_f * 0.5:
        results.append(
            RuleResult(
                "wage_underpaid",
                RULES_VERSION,
                False,
                "high",
                "paid_far_below_contract",
                None,
                {"expected": expected_f, "received": received},
            )
        )
    if not results:
        results.append(RuleResult("checkin_ok", RULES_VERSION, True, "info", "checkin_ok", None))
    return results


OFFER_FIELDS = [
    "employer",
    "destination",
    "job_title",
    "salary",
    "fee_asked",
    "visa_type",
    "duration",
    "hours",
    "accommodation",
    "return_ticket",
    "agent",
    "license_number",
    "payment_method",
    "clauses_present",
]