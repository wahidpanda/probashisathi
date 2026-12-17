import logging

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


def send_telegram(chat_id: str | int | None, text: str) -> bool:
    settings = get_settings()
    if not chat_id or not settings.telegram_bot_token:
        return False
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
    try:
        r = httpx.post(url, json={"chat_id": int(chat_id), "text": text[:4096]}, timeout=15.0)
        if r.status_code >= 400:
            logger.warning("Telegram notify failed: %s %s", r.status_code, r.text[:300])
            return False
        return True
    except Exception as e:
        logger.warning("Telegram notify error: %s", e)
        return False
