import logging
import re

from fastapi import APIRouter, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.agents.graph import run_agent
from app.bots.keyboards import main_menu_keyboard, upload_links_text
from app.bots.messages_tg import (
    MSG_CMD_HELP,
    MSG_GREET_ASK_EMAIL,
    MSG_LINK_FAIL,
    MSG_LINK_OK,
    MSG_LOGIN_BAD_EMAIL,
    MSG_NEED_WEB,
    MSG_READY,
    MSG_SERVER_BUSY,
    MSG_UID_FAIL,
    fmt_uid_prompt,
    fmt_welcome_back,
)
from app.bots.telegram_files import bytes_to_b64, download_telegram_file
from app.config import get_settings
from app.db.models import TelegramLoginPending, User
from app.db.session import SessionLocal
from app.media.asr import transcribe_audio
from app.services.auth import (
    complete_telegram_uid_login,
    ensure_worker_profile,
    link_telegram,
    normalize_public_uid,
    start_telegram_uid_login,
)
from app.services.chat_persist import (
    append_messages,
    apply_agent_side_effects,
    load_agent_session,
    save_agent_session,
    session_from_agent_out,
)
from app.services.telegram_onboarding import ensure_greet_pending, handle_onboarding_text

logger = logging.getLogger(__name__)
router = APIRouter()
settings = get_settings()

_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", re.I)
_CMD_RE = re.compile(r"^/(\w+)(?:@\S+)?(?:\s+([\s\S]*))?$", re.I)


def _split_command(text: str) -> tuple[str | None, str]:
    raw = text.strip()
    m = _CMD_RE.match(raw)
    if not m:
        return None, raw
    return "/" + m.group(1).lower(), (m.group(2) or "").strip()


def _detect_language(text: str, user_lang: str | None) -> str:
    if user_lang and user_lang.startswith("bn"):
        return "bn"
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn"
    if re.search(r"\b(ki|kemon|ache|hobe|lagbe|ami|apni|taka|fee|visa)\b", text.lower()):
        return "bn"
    if re.search(r"[a-zA-Z]", text):
        return "en"
    return "bn"


def _user_display(user: User | None, from_user: dict) -> str | None:
    name = (user.display_name if user and user.display_name else None) or from_user.get(
        "first_name"
    )
    if not name:
        return None
    return name.strip().rstrip(",").strip() or None


async def _telegram_api(method: str, payload: dict):
    import httpx

    if not settings.telegram_bot_token:
        return
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/{method}"
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.post(url, json=payload)
        if r.status_code >= 400:
            logger.warning("Telegram %s failed: %s %s", method, r.status_code, r.text[:500])


async def _send_text(chat_id: int, text: str, *, with_menu: bool = False):
    payload: dict = {"chat_id": chat_id, "text": text[:4096]}
    if with_menu:
        payload["reply_markup"] = main_menu_keyboard()
    await _telegram_api("sendMessage", payload)


async def _typing(chat_id: int):
    await _telegram_api("sendChatAction", {"chat_id": chat_id, "action": "typing"})


async def _run_chat(
    db: Session,
    user: User,
    message: dict,
    *,
    chat_id: int,
    text: str | None = None,
    image_b64: str | None = None,
    audio_b64: str | None = None,
    intent: str | None = None,
) -> str:
    await _typing(chat_id)
    worker = ensure_worker_profile(db, user)
    lang = _detect_language(text or "", user.language)
    persisted = load_agent_session(db, user.id)
    state = {
        **persisted,
        "user_id": user.id,
        "worker_id": worker.id,
        "channel": "telegram",
        "language": lang,
        "text": text,
        "image_b64": image_b64,
        "audio_b64": audio_b64,
        "intent": intent,
        "display_name": user.display_name,
    }
    out = run_agent(state)
    apply_agent_side_effects(db, worker, out)
    session_out = session_from_agent_out(out)
    save_agent_session(db, user.id, session_out)
    reply = out.get("response_bn") or MSG_READY.split("\n\n— English —\n")[0]
    name = _user_display(user, message.get("from") or {})
    if name and not reply.strip().startswith(name):
        reply = f"{name}, {reply}"
    append_messages(
        db,
        user.id,
        user_text=text,
        assistant_text=reply,
        channel="telegram",
        law_references=out.get("law_references"),
    )
    db.commit()
    return reply[:4096]


async def _handle_service_callback(chat_id: int, user: User, data: str, message: dict, db: Session):
    from_user = message.get("from") or {}
    if data == "svc:menu":
        await _send_text(chat_id, fmt_welcome_back(_user_display(user, from_user)), with_menu=True)
        return
    if data == "svc:upload":
        await _send_text(chat_id, upload_links_text(), with_menu=True)
        return
    if data == "svc:emergency":
        reply = await _run_chat(
            db, user, message, chat_id=chat_id, text="জরুরি সাহায্য দরকার", intent="emergency"
        )
        await _send_text(chat_id, reply, with_menu=True)
        return
    if data == "svc:checkin":
        reply = await _run_chat(
            db, user, message, chat_id=chat_id, text="সাপ্তাহিক চেক-ইন", intent="checkin"
        )
        await _send_text(chat_id, reply, with_menu=True)
        return
    if data == "svc:offer":
        reply = await _run_chat(
            db, user, message, chat_id=chat_id, text="আমার অফার/চুক্তি যাচাই", intent="offer_screen"
        )
        await _send_text(chat_id, reply, with_menu=True)
        return
    if data == "svc:law":
        reply = await _run_chat(
            db,
            user,
            message,
            chat_id=chat_id,
            text="বৈধ ফি ও এজেন্সি সম্পর্কে আইনি পরামর্শ চাই",
        )
        await _send_text(chat_id, reply, with_menu=True)
        return
    await _send_text(chat_id, MSG_CMD_HELP, with_menu=True)


@router.post("/telegram")
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
):
    if settings.telegram_webhook_secret and x_telegram_bot_api_secret_token != settings.telegram_webhook_secret:
        raise HTTPException(403, "Invalid webhook secret")

    update = await request.json()

    callback = update.get("callback_query")
    if callback:
        cb_id = callback["id"]
        from_user = callback.get("from") or {}
        telegram_id = str(from_user.get("id"))
        data = callback.get("data") or ""
        msg = callback.get("message") or {}
        chat_id = msg.get("chat", {}).get("id")
        await _telegram_api("answerCallbackQuery", {"callback_query_id": cb_id})
        db: Session = SessionLocal()
        try:
            user = db.query(User).filter(User.telegram_id == telegram_id).first()
            if not user or not chat_id:
                if chat_id:
                    await _send_text(chat_id, MSG_GREET_ASK_EMAIL)
                return {"ok": True}
            await _handle_service_callback(chat_id, user, data, {"from": from_user}, db)
        except Exception:
            logger.exception("telegram callback failed")
            if chat_id:
                await _send_text(chat_id, MSG_SERVER_BUSY, with_menu=True)
        finally:
            db.close()
        return {"ok": True}

    message = update.get("message") or update.get("edited_message")
    if not message:
        return {"ok": True}

    chat_id = message["chat"]["id"]
    telegram_id = str(message["from"]["id"])
    first_name = message["from"].get("first_name")
    text = (message.get("text") or "").strip()
    cmd, args = _split_command(text)
    if cmd == "/start" or text.startswith("/start"):
        cmd = "/start"

    db = SessionLocal()
    try:
        linked_user = db.query(User).filter(User.telegram_id == telegram_id).first()

        if cmd == "/start":
            if linked_user:
                await _send_text(
                    chat_id, fmt_welcome_back(_user_display(linked_user, message["from"])), with_menu=True
                )
            else:
                ensure_greet_pending(db, telegram_id)
                await _send_text(chat_id, MSG_GREET_ASK_EMAIL)
            return {"ok": True}

        if cmd == "/login":
            email = args.strip().lower()
            if not email or not _EMAIL_RE.match(email):
                await _send_text(chat_id, MSG_LOGIN_BAD_EMAIL)
                return {"ok": True}
            matched = start_telegram_uid_login(db, telegram_id, email)
            if not matched:
                await _send_text(chat_id, MSG_NEED_WEB)
                return {"ok": True}
            await _send_text(chat_id, fmt_uid_prompt(email))
            return {"ok": True}

        if cmd == "/link":
            code = args.strip()
            if not code:
                await _send_text(chat_id, MSG_CMD_HELP)
                return {"ok": True}
            user = link_telegram(db, code, telegram_id)
            if user and first_name:
                user.display_name = first_name[:128]
                db.commit()
            reply = MSG_LINK_OK if user else MSG_LINK_FAIL
            await _send_text(chat_id, reply, with_menu=bool(user))
            return {"ok": True}

        if not linked_user:
            pending = db.get(TelegramLoginPending, telegram_id)
            step = getattr(pending, "step", "") if pending else ""
            if pending and step == "awaiting_uid" and text and not cmd:
                uid_try = normalize_public_uid(text)
                user = complete_telegram_uid_login(db, telegram_id, uid_try, display_name=first_name)
                if user:
                    await _send_text(chat_id, MSG_LINK_OK, with_menu=True)
                    await _send_text(
                        chat_id, fmt_welcome_back(_user_display(user, message["from"])), with_menu=True
                    )
                else:
                    await _send_text(chat_id, MSG_UID_FAIL)
                return {"ok": True}

            if text and not cmd:
                reply = handle_onboarding_text(db, telegram_id, text, display_name=first_name)
                if reply:
                    linked_now = db.query(User).filter(User.telegram_id == telegram_id).first()
                    await _send_text(chat_id, reply, with_menu=bool(linked_now))
                    return {"ok": True}

            if cmd:
                await _send_text(chat_id, MSG_CMD_HELP)
            else:
                ensure_greet_pending(db, telegram_id)
                await _send_text(chat_id, MSG_GREET_ASK_EMAIL)
            return {"ok": True}

        user = linked_user
        image_b64 = None
        audio_b64 = None
        body_text = text

        if message.get("photo"):
            file_id = message["photo"][-1]["file_id"]
            raw, _ = await download_telegram_file(file_id)
            image_b64 = bytes_to_b64(raw)
            body_text = text or "offer_screen"
            reply = await _run_chat(
                db,
                user,
                message,
                chat_id=chat_id,
                text=body_text,
                image_b64=image_b64,
                intent="offer_screen",
            )
            await _send_text(chat_id, reply, with_menu=True)
            return {"ok": True}

        if message.get("voice"):
            file_id = message["voice"]["file_id"]
            raw, mime = await download_telegram_file(file_id)
            transcript = transcribe_audio(raw, mime)
            body_text = transcript if transcript and not transcript.startswith("[") else (text or "voice")
            reply = await _run_chat(db, user, message, chat_id=chat_id, text=body_text)
            await _send_text(chat_id, reply, with_menu=True)
            return {"ok": True}

        if cmd is not None and cmd.startswith("/"):
            await _send_text(chat_id, MSG_CMD_HELP)
            return {"ok": True}

        reply = await _run_chat(db, user, message, chat_id=chat_id, text=body_text or "হ্যালো")
        await _send_text(chat_id, reply, with_menu=True)
    except Exception:
        logger.exception("telegram message handler failed")
        await _send_text(chat_id, MSG_SERVER_BUSY, with_menu=True)
    finally:
        db.close()

    return {"ok": True}