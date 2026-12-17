import base64
import tempfile
from pathlib import Path

from app.llm.provider import get_llm


def transcribe_audio(audio_bytes: bytes, mime: str = "audio/ogg") -> str:
    """Transcribe via Gemini multimodal when available; otherwise return placeholder."""
    llm = get_llm()
    if llm.primary is None:
        return "[voice note received — set OPENROUTER_API_KEY or GOOGLE_API_KEY for transcription]"
    try:
        from langchain_core.messages import HumanMessage

        b64 = base64.b64encode(audio_bytes).decode()
        msg = HumanMessage(
            content=[
                {
                    "type": "text",
                    "text": "Transcribe this audio in Bangla or English. Return plain transcript only.",
                },
                {
                    "type": "media",
                    "mime_type": mime,
                    "data": b64,
                },
            ]
        )
        resp = llm.primary.invoke([msg])
        return str(resp.content)
    except Exception:
        return "[transcription failed]"


def transcribe_file(path: Path) -> str:
    return transcribe_audio(path.read_bytes())