import re

CHECKIN_QUESTIONS = [
    ("paid", "এই সপ্তাহে মজুরি পেয়েছেন কি? (হ্যাঁ/না)"),
    ("amount", "কত পেয়েছেন? (সংখ্যায়)"),
    ("same_job", "চুক্তির কাজই করছেন কি? (হ্যাঁ/না)"),
    ("hours", "গড়ে কত ঘণ্টা কাজ?"),
]


def _parse_yes_no(text: str) -> bool | None:
    t = text.strip().lower()
    if t in {"হ্যাঁ", "ha", "yes", "y", "হ্যা", "ji"}:
        return True
    if t in {"না", "no", "n", "na"}:
        return False
    return None


def checkin_node(state: dict) -> dict:
    partial = dict(state.get("checkin_partial") or {})
    answered = len(partial)
    text = (state.get("text") or "").strip()

    if text and answered < len(CHECKIN_QUESTIONS):
        key, _ = CHECKIN_QUESTIONS[answered]
        if key in {"paid", "same_job"}:
            partial[key] = _parse_yes_no(text)
        else:
            try:
                partial[key] = float(re.sub(r"[^\d.]", "", text) or "0")
            except ValueError:
                partial[key] = None

    if len(partial) < len(CHECKIN_QUESTIONS):
        _, q = CHECKIN_QUESTIONS[len(partial)]
        return {
            **state,
            "checkin_step": len(partial),
            "checkin_partial": partial,
            "response_bn": q,
            "interrupt": "checkin",
        }

    return {**state, "checkin_partial": partial, "checkin_step": len(CHECKIN_QUESTIONS), "interrupt": ""}