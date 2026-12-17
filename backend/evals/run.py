"""Offline evaluation gate for CI."""

import json
import sys
from pathlib import Path

from app.rules.engine import check_offer, compare_checkin_to_contract

DATA = Path(__file__).parent / "dataset_samples.json"


def main() -> int:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    missed = 0
    total = 0
    for row in data.get("checkins", []):
        total += 1
        results = compare_checkin_to_contract(row["contract"], row["checkin"])
        ids = {r.rule_id for r in results if not r.passed}
        for exp in row["expect"]:
            if exp not in ids:
                missed += 1
                print(f"MISS recall {exp} in {ids}")

    for row in data.get("contracts", []):
        results = check_offer(row["input"])
        failed = {r.rule_id for r in results if not r.passed}
        for exp in row.get("expect_violation_ids", []):
            total += 1
            if exp not in failed:
                missed += 1
                print(f"MISS expected violation {exp} got {failed}")

    for row in data.get("contracts", []):
        if not row.get("expect_violation_ids"):
            total += 1
            failed = [r for r in check_offer(row["input"]) if not r.passed]
            if failed:
                missed += 1
                print(f"FALSE POSITIVE {failed}")

    recall = 1 - (missed / max(total, 1))
    print(f"eval score: {recall:.2f} missed={missed} total={total}")
    if recall < 0.95:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())