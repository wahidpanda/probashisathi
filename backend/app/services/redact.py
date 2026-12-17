import re

PASSPORT_RE = re.compile(r"\b[A-Z]{1,2}\d{6,9}\b", re.I)
NID_RE = re.compile(r"\b\d{10,17}\b")
PHONE_RE = re.compile(r"\b(\+?88)?01[3-9]\d{8}\b")
BKASH_RE = re.compile(r"\b01[3-9]\d{8}\b")


def redact_pii(text: str) -> str:
    if not text:
        return text
    out = PASSPORT_RE.sub("[PASSPORT]", text)
    out = PHONE_RE.sub("[PHONE]", out)
    out = BKASH_RE.sub("[PHONE]", out)
    out = NID_RE.sub("[NID]", out)
    return out