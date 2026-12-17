import base64

from app.agents.state import GraphState
from app.media.ocr import extract_from_text, extract_offer_fields
from app.rules.engine import check_offer


def offer_screen_node(state: GraphState) -> GraphState:
    extracted = state.get("extracted") or {}
    if state.get("image_b64"):
        img = base64.b64decode(state["image_b64"])
        extracted = extract_offer_fields(img)
    elif state.get("text"):
        extracted = extract_from_text(state["text"])
    results = check_offer(extracted)
    return {
        **state,
        "extracted": extracted,
        "rule_results": [r.__dict__ for r in results],
        "violations": [r.__dict__ for r in results if not r.passed],
    }