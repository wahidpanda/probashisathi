import base64
import re

from app.agents.state import GraphState
from app.media.asr import transcribe_audio
from app.services.agency import extract_license
from app.services.fair_cost import is_fair_cost_query


INTENT_PATTERNS: list[tuple[str, str]] = [
    (r"জরুর|emergency|help me|sos|পাসপোর্ট", "emergency"),
    (r"অভিযোগ|complaint|bm b?et|oep", "complaint"),
    (r"চেক|check.?in|সাপ্তাহ", "checkin"),
    (r"মজুরি|wage|পেমেন্ট|বেতন", "wage"),
    (r"চুক্তি|contract|অফার|offer|ভিসা", "offer_screen"),
    (r"আইন|নিয়ম|kanun|law|ধারা|বিধি|অধিকার|rights", "question"),
]


def classify_intent(text: str) -> str:
    lower = text.lower()
    if re.search(INTENT_PATTERNS[0][0], lower, re.I):
        return "emergency"
    if is_fair_cost_query(text) or (extract_license(text) and not re.search(r"অভিযোগ|complaint", lower)):
        return "fair_cost"
    for pattern, intent in INTENT_PATTERNS:
        if re.search(pattern, lower, re.I):
            return intent
    return "question"


def intake_node(state: GraphState) -> GraphState:
    text = state.get("text") or ""
    if state.get("audio_b64") and not text:
        audio = base64.b64decode(state["audio_b64"])
        text = transcribe_audio(audio)
    intent = state.get("intent")
    if not intent or intent == "menu":
        intent = classify_intent(text)
    return {**state, "text": text, "intent": intent}