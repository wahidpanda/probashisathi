from datetime import datetime, timedelta

from app.agents.state import GraphState
from app.llm.provider import get_llm
from app.rag.retriever import retrieve_law_snippets

COMPLAINT_SYSTEM = """Draft a formal migrant worker complaint in Bangla for BMET/OEP.
Use only provided facts and law snippets. Structure: summary, timeline, violations, requested remedy, evidence list.
Do not claim guaranteed outcome."""


def complaint_node(state: GraphState) -> GraphState:
    facts = {
        "extracted": state.get("extracted"),
        "violations": state.get("violations"),
        "checkin": state.get("checkin_partial"),
        "text": state.get("text"),
    }
    snippets = retrieve_law_snippets("overseas employment complaint recruitment fee")
    llm = get_llm()
    try:
        draft = llm.invoke(
            COMPLAINT_SYSTEM,
            f"Facts: {facts}\nLaw snippets: {snippets}",
        )
    except Exception:
        draft = "অভিযোগ খসড়া তৈরি করতে LLM কনফিগার করুন (OPENROUTER_API_KEY বা GOOGLE_API_KEY)।"
    deadlines = {
        "review_by": (datetime.utcnow() + timedelta(days=7)).isoformat(),
        "bmert_guidance_days": 120,
    }
    return {
        **state,
        "complaint_draft": draft,
        "interrupt": "complaint_review",
        "response_bn": "অভিযোগের খসড়া প্রস্তুত। অনুগ্রহ করে পড়ে অনুমোদন দিন।",
        "deadlines": deadlines,
    }