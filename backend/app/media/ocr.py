import base64
import json

from PIL import Image
import io

try:
    import pytesseract
except ImportError:
    pytesseract = None

from app.llm.provider import get_llm
from app.rules.engine import OFFER_FIELDS


EXTRACT_SYSTEM = f"""You extract migrant job contract fields. For each field provide value and evidence_snippet from the document.
Fields: {", ".join(OFFER_FIELDS)}.
Discard any value without evidence_snippet. Never say the document is safe.
Return JSON: {{"fields": {{"field": {{"value": ..., "evidence_snippet": "..."}}}}}}"""


def _tesseract_ocr(image_bytes: bytes) -> str:
    if pytesseract is None:
        return ""
    img = Image.open(io.BytesIO(image_bytes))
    return pytesseract.image_to_string(img, lang="ben+eng")


def extract_offer_fields(image_bytes: bytes, mime: str = "image/jpeg") -> dict:
    llm = get_llm()
    ocr_text = _tesseract_ocr(image_bytes)
    combined_hint = ocr_text[:4000] if ocr_text else ""

    if llm.primary is not None:
        try:
            from langchain_core.messages import HumanMessage

            b64 = base64.b64encode(image_bytes).decode()
            msg = HumanMessage(
                content=[
                    {"type": "text", "text": EXTRACT_SYSTEM + "\nOCR hint:\n" + combined_hint},
                    {"type": "media", "mime_type": mime, "data": b64},
                ]
            )
            raw = str(llm.primary.invoke([msg]).content)
            if raw.startswith("```"):
                raw = raw.strip("`").replace("json", "", 1)
            data = json.loads(raw)
            flat: dict = {"_raw_snippet": ocr_text[:2000]}
            for k, v in data.get("fields", {}).items():
                if isinstance(v, dict) and v.get("evidence_snippet"):
                    flat[k] = v.get("value")
            return flat
        except Exception:
            pass

    return {"_raw_snippet": combined_hint, "note": "vision extraction unavailable"}


def extract_from_text(text: str) -> dict:
    llm = get_llm()
    try:
        return llm.invoke_json(EXTRACT_SYSTEM, text)
    except Exception:
        return {"_raw_snippet": text[:2000]}