from app.agents.state import GraphState
from app.media.tts import speak_bangla

BN_MESSAGES = {
    "agency_invalid": "লাইসেন্স নম্বরটি আমাদের রেফারেন্স তালিকায় নেই — BMET/OEP দিয়ে যাচাই করুন।",
    "fee_exceeds_legal": "চার্জ করা ফি আইনি সীমার বেশি হতে পারে।",
    "visit_or_free_visa": "'ফ্রি ভিসা' বা ভিজিট ভিসায় কাজ সাধারণত আইনি নয় — সতর্ক থাকুন।",
    "different_job_than_contract": "চুক্তির চেয়ে ভিন্ন কাজ করা গুরুতর লঙ্ঘন হতে পারে।",
    "not_paid_this_period": "মজুরি না পাওয়া রেকর্ড হয়েছে — প্রমাণ সংরক্ষণ করুন।",
}


def explainer_node(state: GraphState) -> GraphState:
    violations = state.get("violations") or []
    if violations:
        keys = [v.get("explanation_key", "") for v in violations if not v.get("passed", True)]
        parts = [BN_MESSAGES.get(k, f"সতর্কতা: {k}") for k in keys if k]
        msg = " ".join(parts) if parts else "কিছু ঝুঁকি চিহ্নিত হয়েছে — বিস্তারিত পর্যালোচনা করুন।"
    else:
        msg = (
            "কোনো স্পষ্ট লঙ্ঘন চিহ্নিত হয়নি, তবে এটি নিরাপদ বলার নিশ্চয়তা নয়। "
            "সরকারি হেল্পলাইনে যাচাই করুন: প্রবাসী বন্ধু ১৬১৩৫।"
        )
    if "নিরাপদ" in msg and "নিশ্চয়তা" not in msg:
        msg = msg.replace("নিরাপদ", "যাচাইকৃত")
    try:
        audio = speak_bangla(msg[:500])
    except Exception:
        audio = ""
    return {**state, "response_bn": msg, "response_audio_b64": audio}