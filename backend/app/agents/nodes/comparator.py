from app.agents.state import GraphState
from app.rules.engine import compare_checkin_to_contract


def comparator_node(state: GraphState) -> GraphState:
    contract = state.get("extracted") or {}
    checkin = state.get("checkin_partial") or {}
    results = compare_checkin_to_contract(contract, checkin)
    return {
        **state,
        "rule_results": [r.__dict__ for r in results],
        "violations": [r.__dict__ for r in results if not r.passed],
    }