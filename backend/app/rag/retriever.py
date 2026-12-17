import json
import re
from functools import lru_cache
from pathlib import Path

_CORPUS = Path(__file__).parent / "corpus"
_LAWS_FILE = _CORPUS / "laws.json"


@lru_cache
def load_laws() -> list[dict]:
    if not _LAWS_FILE.exists():
        return []
    return json.loads(_LAWS_FILE.read_text(encoding="utf-8"))


def _score_law(law: dict, tokens: list[str]) -> int:
    blob = " ".join(
        str(law.get(k, ""))
        for k in (
            "id",
            "tags",
            "title_en",
            "title_bn",
            "summary_en",
            "summary_bn",
            "source_en",
            "source_bn",
        )
    ).lower()
    return sum(2 if t in blob else 0 for t in tokens)


def retrieve_laws(query: str, k: int = 4) -> list[dict]:
    laws = load_laws()
    if not laws:
        return []
    tokens = [t for t in re.split(r"\W+", query.lower()) if len(t) > 2][:12]
    if not tokens:
        return laws[:k]
    ranked = sorted(laws, key=lambda law: _score_law(law, tokens), reverse=True)
    top = [l for l in ranked if _score_law(l, tokens) > 0][:k]
    return top or laws[:k]


def format_laws_for_llm(laws: list[dict]) -> str:
    lines = []
    for law in laws:
        lines.append(
            f"[{law['id']}] {law.get('source_en')} §{law.get('section','')}: "
            f"{law.get('summary_en')} | BN: {law.get('summary_bn')}"
        )
    return "\n".join(lines)


def law_references(laws: list[dict], locale: str = "bn") -> list[dict]:
    refs = []
    for law in laws:
        refs.append(
            {
                "id": law["id"],
                "source": law.get("source_bn") if locale == "bn" else law.get("source_en"),
                "section": law.get("section"),
                "title": law.get("title_bn") if locale == "bn" else law.get("title_en"),
                "summary": law.get("summary_bn") if locale == "bn" else law.get("summary_en"),
                "url": law.get("url"),
            }
        )
    return refs


def retrieve_law_snippets(query: str, k: int = 3) -> list[str]:
    laws = retrieve_laws(query, k=k)
    if laws:
        return [f"{l['id']}: {l.get('summary_en', '')}" for l in laws]
    if _CORPUS.exists():
        q = query.lower()
        hits: list[str] = []
        for path in _CORPUS.glob("*.txt"):
            text = path.read_text(encoding="utf-8")
            if any(w in text.lower() for w in q.split()[:5]):
                hits.append(text[:800])
        if hits:
            return hits[:k]
    return [
        "oem-act-s21-fees: Recruitment fees must follow government caps.",
        "bmet-license-verify: Verify agency license on BMET.",
        "helpline-16135: Call Probashi Bandhu 16135.",
    ][:k]