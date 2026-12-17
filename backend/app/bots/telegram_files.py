import base64
import logging

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


async def download_telegram_file(file_id: str) -> tuple[bytes, str]:
    import httpx

    if not settings.telegram_bot_token:
        return b"", "application/octet-stream"
    base = f"https://api.telegram.org/bot{settings.telegram_bot_token}"
    async with httpx.AsyncClient(timeout=60) as client:
        meta = await client.get(f"{base}/getFile", params={"file_id": file_id})
        meta.raise_for_status()
        path = meta.json()["result"]["file_path"]
        mime = "image/jpeg" if path.lower().endswith((".jpg", ".jpeg")) else "application/octet-stream"
        if path.lower().endswith(".ogg") or path.lower().endswith(".oga"):
            mime = "audio/ogg"
        data = await client.get(f"https://api.telegram.org/file/bot{settings.telegram_bot_token}/{path}")
        data.raise_for_status()
        return data.content, mime


def bytes_to_b64(data: bytes) -> str:
    return base64.b64encode(data).decode()