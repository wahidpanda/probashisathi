import pytest

from app.rules.engine import (
    RULES_VERSION,
    check_agency_license,
    check_fee_cap,
    check_mandatory_clauses,
    check_offer,
    check_passport_terms,
    check_payment_method,
    check_salary_sanity,
    check_visa_type,
    compare_checkin_to_contract,
    normalize_license,
)


def test_normalize_license():
    assert normalize_license("rl1857") == "RL-1857"


def test_agency_valid():
    r = check_agency_license("RL-1857")
    assert r.passed and r.rule_id == "agency_valid"


def test_agency_revoked():
    r = check_agency_license("RL-0001")
    assert not r.passed and r.rule_id == "agency_inactive"


def test_agency_missing():
    r = check_agency_license(None)
    assert not r.passed


def test_fee_over_cap():
    r = check_fee_cap("SAU", 200000)
    assert not r.passed and r.rule_id == "fee_over_cap"


def test_fee_within_cap():
    r = check_fee_cap("SAU", 50000)
    assert r.passed


def test_visit_visa_flag():
    r = check_visa_type("visit visa", "free visa travel")
    assert not r.passed and r.severity == "critical"


def test_work_visa_ok():
    r = check_visa_type("employment visa", "")
    assert r.passed


def test_clauses_missing():
    results = check_mandatory_clauses(["overtime"])
    assert any(not r.passed for r in results)


def test_clauses_complete():
    results = check_mandatory_clauses(
        ["overtime", "food_or_allowance", "medical_care", "return_airfare", "termination_notice", "dispute_resolution"]
    )
    assert results[0].passed


def test_payment_informal():
    r = check_payment_method("cash", "send money to my bKash")
    assert not r.passed


def test_passport_hold():
    r = check_passport_terms("employer will hold passport deposit")
    assert not r.passed


def test_salary_trap():
    r = check_salary_sanity(50000, "SAR")
    assert not r.passed


def test_compare_job_substitution():
    results = compare_checkin_to_contract({"salary": 1000}, {"same_job": False, "paid": True})
    assert any(r.rule_id == "job_substitution" for r in results)


def test_compare_unpaid():
    results = compare_checkin_to_contract({"salary": 1000}, {"same_job": True, "paid": False})
    assert any(r.rule_id == "wage_unpaid" for r in results)


def test_check_offer_integration():
    extracted = {
        "license_number": "RL-0001",
        "destination": "SAU",
        "fee_asked": 999999,
        "visa_type": "tourist",
        "payment_method": "bKash",
        "clauses_present": [],
        "_raw_snippet": "passport deposit required",
        "salary": 99999,
    }
    results = check_offer(extracted)
    failed = [r for r in results if not r.passed]
    assert len(failed) >= 4
    assert all(r.version == RULES_VERSION for r in results)


def test_explainer_never_safe_verdict():
    from app.agents.nodes.explainer import explainer_node

    out = explainer_node({"violations": []})
    assert "নিরাপদ" not in out["response_bn"] or "নিশ্চয়তা" in out["response_bn"]