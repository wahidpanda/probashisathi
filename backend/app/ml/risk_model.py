"""Agency risk scoring (Phase 2) — stub with explainable heuristic for MVP dashboards."""

from collections import defaultdict


def score_agencies(violation_rows: list[dict]) -> dict[str, float]:
    """Higher score = higher risk. Input: list of {agency_license, severity}."""
    weights = {"critical": 3.0, "high": 2.0, "medium": 1.0, "low": 0.5, "info": 0.1}
    totals: dict[str, float] = defaultdict(float)
    for row in violation_rows:
        lic = row.get("agency_license") or "unknown"
        totals[lic] += weights.get(row.get("severity", "medium"), 1.0)
    return dict(totals)