import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

_DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "migration_costs.json"

_BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

_NUMBER_WORDS = {
    "এক": 1, "দুই": 2, "দু": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "পাচ": 5, "ছয়": 6, "ছয়": 6, "ছয়": 6,
    "সাত": 7, "আট": 8, "নয়": 9, "নয়": 9, "দশ": 10, "সাড়ে": None,
    "ek": 1, "dui": 2, "tin": 3, "char": 4, "panch": 5, "pach": 5, "paach": 5, "choy": 6,
    "sat": 7, "shat": 7, "at": 8, "noy": 9, "dosh": 10,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
}

_UNIT_RE = r"(লাখ|লক্ষ|হাজার|lakhs|lakh|lacs|lac|lak\b|hajar|hazar|thousand|k\b)"
_AMOUNT_RE = re.compile(r"(\d+(?:[.,]\d+)*)\s*" + _UNIT_RE + r"?", re.I)
_WORD_AMOUNT_RE = re.compile(r"(সাড়ে\s*)?([\u0980-\u09FFa-z]+)\s*" + _UNIT_RE, re.I)

_COST_HINT = re.compile(
    r"খরচ|ফি\b|fee|cost|charge|চায়|চায়|চাইছে|চাচ্ছে|নিচ্ছে|নিয়েছে|নিয়েছে|নিবে|নেবে|দিতে\s*হবে|লাগবে|"
    r"lagbe|chay|chaise|chacche|nibe|nise|niyeche|dilam|দিয়েছি|দিয়েছি|দিলাম|এজেন্সি|agency|দালাল|dalal|broker|"
    r"ভিসা|visa|টাকা|taka|tk|৳",
    re.I,
)
_WAGE_HINT = re.compile(r"বেতন|মজুরি|salary|wage|beton|মাসে|per month|monthly", re.I)
_DOMESTIC_HINT = re.compile(r"গৃহকর্মী|গৃহ\s*কর্মী|housemaid|house\s*maid|domestic|maid|বাসার কাজ|বুয়া", re.I)


@lru_cache
def load_costs() -> dict[str, Any]:
    return json.loads(_DATA_FILE.read_text(encoding="utf-8"))


def list_countries() -> list[dict[str, Any]]:
    return load_costs()["countries"]


def get_country(code: str) -> dict[str, Any] | None:
    code = (code or "").strip().upper()
    return next((c for c in list_countries() if c["code"] == code), None)


def sources_for(country: dict[str, Any]) -> list[dict[str, str]]:
    all_sources = load_costs()["sources"]
    return [all_sources[s] for s in country.get("sources", []) if s in all_sources]


def find_country(text: str) -> dict[str, Any] | None:
    lower = (text or "").lower()
    for c in list_countries():
        names = {c["name_en"].lower(), c["name_bn"], *[a.lower() for a in c.get("aliases", [])]}
        for name in names:
            if re.search(r"[a-z]", name):
                if re.search(rf"\b{re.escape(name)}\b", lower):
                    return c
            elif name in lower:
                return c
    return None


def _unit_multiplier(unit: str | None) -> int:
    if not unit:
        return 1
    u = unit.lower()
    if u in ("লাখ", "লক্ষ", "lakh", "lakhs", "lac", "lacs", "lak"):
        return 100_000
    return 1_000


def extract_amount_bdt(text: str) -> int | None:
    """Largest plausible migration-sized taka amount in the text (10k–1 crore)."""
    norm = (text or "").translate(_BN_DIGITS)
    found: list[int] = []
    for num, unit in _AMOUNT_RE.findall(norm):
        cleaned = num.replace(",", "")
        try:
            value = float(cleaned)
        except ValueError:
            continue
        found.append(int(value * _unit_multiplier(unit)))
    for half, word, unit in _WORD_AMOUNT_RE.findall(norm.lower()):
        base = _NUMBER_WORDS.get(word.strip())
        if not base:
            continue
        value = base + (0.5 if half else 0)
        found.append(int(value * _unit_multiplier(unit)))
    plausible = [v for v in found if 10_000 <= v <= 10_000_000]
    return max(plausible) if plausible else None


def is_fair_cost_query(text: str) -> bool:
    if not text or _WAGE_HINT.search(text):
        return False
    has_amount = extract_amount_bdt(text) is not None
    if has_amount and _COST_HINT.search(text):
        return True
    asks_cap = re.search(r"খরচ\s*কত|সরকারি\s*খরচ|কত\s*টাকা\s*লাগ|migration cost|how much.*(cost|pay)|khoroch", text, re.I)
    return bool(asks_cap and find_country(text))


def assess(country: dict[str, Any], amount: int | None, *, female_domestic: bool = False) -> dict[str, Any]:
    cap = 0 if (female_domestic and country["code"] == "SA") else int(country["max_bdt"])
    out: dict[str, Any] = {
        "country": {k: country[k] for k in ("code", "name_en", "name_bn")},
        "max_bdt": cap,
        "order": country.get("order"),
        "special_bn": country.get("special_bn"),
        "special_en": country.get("special_en"),
        "sources": sources_for(country),
        "amount_bdt": amount,
        "verdict": "info",
        "excess_bdt": None,
        "ratio": None,
    }
    if amount is None:
        return out
    excess = amount - cap
    out["excess_bdt"] = max(excess, 0)
    out["ratio"] = round(amount / cap, 2) if cap else None
    if excess <= 0:
        out["verdict"] = "within"
    elif cap and amount <= cap * 1.1:
        out["verdict"] = "slightly_over"
    else:
        out["verdict"] = "over"
    return out


def fmt_bdt(n: int | None, *, bn: bool = True) -> str:
    if n is None:
        return "-"
    s = str(int(n))
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ",".join(parts) + "," + tail
    if bn:
        s = s.translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))
        return f"৳{s}"
    return f"Tk {s}"


def build_reply(result: dict[str, Any], *, bn: bool = True) -> str:
    c = result["country"]
    cap = result["max_bdt"]
    amount = result["amount_bdt"]
    src_lines = "\n".join(f"• {s['title']}" for s in result["sources"][:2])
    if bn:
        lines = [f"🧾 {c['name_bn']} যেতে সরকার নির্ধারিত সর্বোচ্চ খরচ: {fmt_bdt(cap)}"]
        if amount is not None:
            lines.append(f"আপনাকে চাওয়া হচ্ছে: {fmt_bdt(amount)}")
            if result["verdict"] == "within":
                lines.append("✅ এটা সরকারি সীমার মধ্যে আছে। তবুও লিখিত রসিদ নিন।")
            elif result["verdict"] == "slightly_over":
                lines.append(f"⚠️ সীমার চেয়ে {fmt_bdt(result['excess_bdt'])} বেশি। খরচের লিখিত হিসাব চান।")
            else:
                ratio = result.get("ratio")
                times = f" (প্রায় {str(ratio).translate(str.maketrans('0123456789', '০১২৩৪৫৬৭৮৯'))} গুণ)" if ratio else ""
                lines.append(f"🚨 সরকারি সীমার চেয়ে {fmt_bdt(result['excess_bdt'])} বেশি{times}। এটা অবৈধ অতিরিক্ত ফি হতে পারে।")
        if result.get("special_bn"):
            lines.append(f"ℹ️ {result['special_bn']}")
        lines += [
            "",
            "করণীয়:",
            "১. প্রতিটি টাকার লিখিত রসিদ নিন (এজেন্সির নাম ও RL নম্বরসহ)।",
            "২. এজেন্সির লাইসেন্স BMET সাইটে (bmet.gov.bd) যাচাই করুন।",
            "৩. বেশি টাকা চাইলে প্রবাসী বন্ধু কল সেন্টার ১৬১৩৫ বা BMET-এ অভিযোগ করুন — অ্যাপের 'অভিযোগ' থেকে 'অবৈধ ফি' টেমপ্লেট ব্যবহার করুন।",
            "",
            f"উৎস (আদেশ: {result.get('order')}):",
            src_lines,
            "এই অঙ্কগুলো সর্বশেষ প্রাপ্ত সরকারি আদেশের; নতুন আদেশ হলে BMET-এ মিলিয়ে নিন।",
        ]
        return "\n".join(lines)
    lines = [f"🧾 Government maximum migration cost for {c['name_en']}: {fmt_bdt(cap, bn=False)}"]
    if amount is not None:
        lines.append(f"Amount asked: {fmt_bdt(amount, bn=False)}")
        if result["verdict"] == "within":
            lines.append("✅ This is within the government cap. Still get a written receipt.")
        elif result["verdict"] == "slightly_over":
            lines.append(f"⚠️ {fmt_bdt(result['excess_bdt'], bn=False)} above the cap. Ask for a written cost breakdown.")
        else:
            lines.append(
                f"🚨 {fmt_bdt(result['excess_bdt'], bn=False)} above the cap (about {result.get('ratio')}x). This may be an illegal excess fee."
            )
    if result.get("special_en"):
        lines.append(f"ℹ️ {result['special_en']}")
    lines += [
        "",
        "What to do:",
        "1. Get a written receipt for every payment (agency name and RL number).",
        "2. Verify the agency licence on bmet.gov.bd.",
        "3. If overcharged, call Probashi Bandhu 16135 or file with BMET — use the 'Illegal fee' complaint template in the app.",
        "",
        f"Sources (order: {result.get('order')}):",
        src_lines,
        "Figures are from the latest government order we found; confirm with BMET if a newer order exists.",
    ]
    return "\n".join(lines)


def build_unknown_country_reply(*, bn: bool = True) -> str:
    names_bn = ", ".join(c["name_bn"] for c in list_countries())
    names_en = ", ".join(c["name_en"] for c in list_countries())
    if bn:
        return (
            "কোন দেশে যাচ্ছেন লিখুন, তাহলে সরকারি সর্বোচ্চ খরচের সাথে মিলিয়ে দেখাব।\n"
            f"উদাহরণ: \"সৌদি যেতে এজেন্সি ৫ লাখ চায়\"\n\nযেসব দেশের সরকারি খরচ আছে: {names_bn}"
        )
    return (
        "Tell me the destination country and I will compare with the government cap.\n"
        f"Example: \"Agency wants 5 lakh for Saudi\"\n\nCountries with a government cap: {names_en}"
    )


def is_female_domestic(text: str) -> bool:
    return bool(_DOMESTIC_HINT.search(text or ""))
