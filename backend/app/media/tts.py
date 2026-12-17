import asyncio
import base64
import tempfile
from pathlib import Path

import edge_tts


async def _synthesize(text: str, voice: str = "bn-BD-NabanitaNeural") -> bytes:
    communicate = edge_tts.Communicate(text, voice)
    path = Path(tempfile.mktemp(suffix=".mp3"))
    await communicate.save(str(path))
    data = path.read_bytes()
    path.unlink(missing_ok=True)
    return data


def speak_bangla(text: str) -> str:
    """Return base64 mp3 for API responses."""
    data = asyncio.run(_synthesize(text))
    return base64.b64encode(data).decode()