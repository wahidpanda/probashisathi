from app.agents.state import GraphState
from app.llm.provider import get_llm
from app.media.tts import speak_bangla
from app.rag.retriever import format_laws_for_llm, law_references, retrieve_laws

LAW_QA_SYSTEM = """You are ProbashiSathi, a Bangla-first assistant for Bangladeshi migrant workers.
Answer using ONLY the law library entries provided. Be clear and practical, not legal advice.
Always end with 1-2 short citation lines like: উৎস: [law_id] — source name.
If unsure, tell the user to call Probashi Bandhu 16135 or verify on BMET site.
Match the user's style: Bangla script, Banglish (Roman), or English. Default Bangla."""


def law_qa_node(state: GraphState) -> GraphState:
    text = state.get("text") or ""
    lang = state.get("language") or "bn"
    laws = retrieve_laws(text, k=5)
    ctx = format_laws_for_llm(laws)
    refs = law_references(laws, locale="bn" if lang.startswith("bn") else "en")

    llm = get_llm()
    try:
        answer = llm.invoke(
            LAW_QA_SYSTEM + "\n\nLaw library:\n" + ctx,
            text,
            fast=state.get("channel") == "telegram",
        )
    except Exception:
        if laws:
            first = laws[0]
            answer = (
                f"{first.get('summary_bn', '')}\n\n"
                f"উৎস: [{first['id']}] {first.get('source_bn', '')}"
            )
        else:
            answer = "এখনই উত্তর তৈরি করা যায়নি। ১৬১৩৫ কল করুন বা /laws থেকে আইন দেখুন।"

    audio = ""
    if state.get("channel") == "web":
        try:
            audio = speak_bangla(answer[:500])
        except Exception:
            audio = ""

    return {
        **state,
        "response_bn": answer,
        "response_audio_b64": audio,
        "law_references": refs,
    }