import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app

settings = get_settings()
client = TestClient(app)


def _post_tg(payload: dict, monkeypatch):
    sent: list[str] = []

    async def fake_send(method: str, body: dict):
        if method == "sendMessage":
            sent.append(body.get("text", ""))

    monkeypatch.setattr("app.bots.telegram._telegram_api", fake_send)
    headers = {}
    if settings.telegram_webhook_secret:
        headers["X-Telegram-Bot-Api-Secret-Token"] = settings.telegram_webhook_secret
    r = client.post("/bots/telegram", json=payload, headers=headers)
    assert r.status_code == 200
    return sent


def test_login_command_not_agent(monkeypatch, telegram_sqlite_db):
    sent = _post_tg(
        {
            "update_id": 1,
            "message": {
                "message_id": 1,
                "from": {"id": 424242},
                "chat": {"id": 424242, "type": "private"},
                "text": "/login@ProbashiSathi_Bot user@example.com",
            },
        },
        monkeypatch,
    )
    assert sent
    assert "482" not in sent[0]  # not random agent reply
    text = " ".join(sent).lower()
    assert "uid" in text or "ps-" in text or "web" in text or "ওয়েব" in sent[0]


def test_split_command_helper():
    from app.bots.telegram import _split_command

    assert _split_command("/login a@b.co") == ("/login", "a@b.co")
    assert _split_command("/login@MyBot a@b.co") == ("/login", "a@b.co")