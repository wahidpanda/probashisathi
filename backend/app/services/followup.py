import io
import json
import logging
import zipfile
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import Complaint, ComplaintStatus, EvidenceFile, User, UserRole, WorkerProfile
from app.services.agency import complaint_agency
from app.services.notify import send_telegram

logger = logging.getLogger(__name__)

DRAFT_NUDGE_DAYS = 3
NGO_REVIEW_DAYS = 7
NGO_SUBMIT_DAYS = 3
AUTHORITY_RESPONSE_DAYS = 30
REPEAT_EVERY_DAYS = 7

_STAGES: dict[str, dict[str, str]] = {
    "draft": {
        "bn": "খসড়া — এখনো পাঠানো হয়নি",
        "en": "Draft — not sent yet",
        "action_bn": "অভিযোগটি এনজিওতে পাঠান, নইলে কেউ দেখবে না।",
        "action_en": "Send it to your NGO so someone can act on it.",
    },
    "ngo_review": {
        "bn": "এনজিও রিভিউর অপেক্ষায়",
        "en": "Waiting for NGO review",
        "action_bn": "এনজিওকে ৭ দিনের মধ্যে রিভিউ করতে হবে।",
        "action_en": "The NGO should review within 7 days.",
    },
    "ngo_submit": {
        "bn": "অনুমোদিত — কর্তৃপক্ষে জমার অপেক্ষায়",
        "en": "Approved — waiting to be filed",
        "action_bn": "এনজিও এটি BMET/কর্তৃপক্ষে জমা দেবে।",
        "action_en": "The NGO should file it with BMET / the authority.",
    },
    "authority": {
        "bn": "কর্তৃপক্ষের জবাবের অপেক্ষায়",
        "en": "Waiting for authority response",
        "action_bn": "৩০ দিনে জবাব না এলে তাগাদা চিঠি পাঠান।",
        "action_en": "If there is no reply in 30 days, send a follow-up letter.",
    },
}


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _log_time(c: Complaint, action: str) -> datetime | None:
    for entry in reversed(c.action_log or []):
        if entry.get("action") == action and entry.get("at"):
            try:
                return _aware(datetime.fromisoformat(entry["at"]))
            except ValueError:
                continue
    return None


def _sent_for_review_at(c: Complaint) -> datetime | None:
    raw = (c.meta or {}).get("sent_for_review_at")
    if raw:
        try:
            return _aware(datetime.fromisoformat(raw))
        except ValueError:
            pass
    return _aware(c.updated_at) or _aware(c.created_at)


def followup_state(c: Complaint, now: datetime | None = None) -> dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    created = _aware(c.created_at) or now
    if c.status == ComplaintStatus.draft:
        stage, start, days, audience = "draft", created, DRAFT_NUDGE_DAYS, ["worker"]
    elif c.status == ComplaintStatus.pending_review:
        stage, start, days, audience = "ngo_review", _sent_for_review_at(c) or created, NGO_REVIEW_DAYS, ["ngo"]
    elif c.status == ComplaintStatus.approved:
        start = _log_time(c, "approved") or _aware(c.updated_at) or created
        stage, days, audience = "ngo_submit", NGO_SUBMIT_DAYS, ["ngo"]
    else:
        start = _log_time(c, "submitted") or _aware(c.updated_at) or created
        stage, days, audience = "authority", AUTHORITY_RESPONSE_DAYS, ["worker", "ngo"]
    due = start + timedelta(days=days)
    seconds_left = (due - now).total_seconds()
    days_left = int(seconds_left // 86400) if seconds_left >= 0 else -int((-seconds_left) // 86400) - 1
    meta = _STAGES[stage]
    return {
        "stage": stage,
        "label_bn": meta["bn"],
        "label_en": meta["en"],
        "action_bn": meta["action_bn"],
        "action_en": meta["action_en"],
        "started_at": start.isoformat(),
        "due_at": due.isoformat(),
        "window_days": days,
        "days_left": days_left,
        "overdue": now > due,
        "audience": audience,
        "followup_letter_ready": stage == "authority",
    }


def _reminder_text(c: Complaint, state: dict[str, Any], *, for_ngo: bool, worker_uid: str | None) -> str:
    late = abs(state["days_left"])
    ref = c.id[:8]
    if for_ngo:
        who = f" ({worker_uid})" if worker_uid else ""
        if state["stage"] == "ngo_review":
            return f"⏰ ProbashiSathi: অভিযোগ #{ref}{who} {late} দিন ধরে রিভিউর অপেক্ষায় (সময়সীমা ৭ দিন)। ড্যাশবোর্ড থেকে অনুমোদন দিন।"
        if state["stage"] == "ngo_submit":
            return f"⏰ ProbashiSathi: অনুমোদিত অভিযোগ #{ref}{who} এখনো কর্তৃপক্ষে জমা হয়নি। আজই জমা দিন।"
        return f"⏰ ProbashiSathi: অভিযোগ #{ref}{who} জমার ৩০ দিন পার — কর্তৃপক্ষের জবাব নেই। ড্যাশবোর্ড থেকে তাগাদা চিঠি তৈরি করুন।"
    if state["stage"] == "draft":
        return f"📝 আপনার অভিযোগ #{ref} এখনো খসড়া অবস্থায় আছে। অ্যাপের 'অভিযোগ' থেকে এনজিওতে পাঠান।"
    return (
        f"⏰ আপনার অভিযোগ #{ref} জমা দেওয়ার {AUTHORITY_RESPONSE_DAYS} দিন পার হয়েছে, জবাব আসেনি।\n"
        "অ্যাপের 'অভিযোগ' থেকে 'তাগাদা চিঠি' তৈরি করে পাঠান, অথবা ১৬১৩৫-এ কল করুন।"
    )


def run_followups(db: Session, now: datetime | None = None) -> dict[str, int]:
    """Send overdue reminders once per stage window, then every REPEAT_EVERY_DAYS."""
    now = now or datetime.now(timezone.utc)
    stats = {"checked": 0, "overdue": 0, "reminders": 0, "telegram_sent": 0}
    staff_cache: dict[str, list[User]] = {}
    for c in db.query(Complaint).all():
        stats["checked"] += 1
        state = followup_state(c, now)
        if not state["overdue"]:
            continue
        stats["overdue"] += 1
        bucket = abs(state["days_left"]) // REPEAT_EVERY_DAYS
        key = f"{state['stage']}:{state['due_at'][:10]}:{bucket}"
        meta = dict(c.meta or {})
        sent = list(meta.get("reminders_sent") or [])
        if key in sent:
            continue
        wp = db.get(WorkerProfile, c.worker_id)
        worker = db.get(User, wp.user_id) if wp else None
        delivered = 0
        if "worker" in state["audience"] and worker and worker.telegram_id:
            delivered += send_telegram(worker.telegram_id, _reminder_text(c, state, for_ngo=False, worker_uid=None))
        if "ngo" in state["audience"] and worker and worker.ngo_organization_id:
            ngo_id = worker.ngo_organization_id
            if ngo_id not in staff_cache:
                staff_cache[ngo_id] = (
                    db.query(User)
                    .filter(User.ngo_organization_id == ngo_id, User.role.in_([UserRole.ngo, UserRole.admin]))
                    .all()
                )
            for staff in staff_cache[ngo_id]:
                if staff.telegram_id:
                    delivered += send_telegram(
                        staff.telegram_id,
                        _reminder_text(c, state, for_ngo=True, worker_uid=worker.public_uid),
                    )
        sent.append(key)
        meta["reminders_sent"] = sent[-20:]
        c.meta = meta
        log = list(c.action_log or [])
        log.append(
            {
                "at": now.isoformat(),
                "actor_id": None,
                "action": "auto_reminder",
                "note": f"{state['stage']} overdue {abs(state['days_left'])}d; telegram={delivered}",
            }
        )
        c.action_log = log
        stats["reminders"] += 1
        stats["telegram_sent"] += delivered
    db.commit()
    return stats


FOLLOWUP_SYSTEM = """You write formal follow-up (reminder) letters for Bangladeshi migrant workers' complaints.
Write in {lang}. Address it to the Director General, BMET (or the Labour Wing / authority named in the complaint).
Keep it under 220 words: subject line, reference to the original complaint and filing date, days elapsed without response,
a short restatement of the issue, a clear request (hearing date / action / written reply within 7 days), and a polite closing.
Do not invent facts, names, amounts or law sections that are not in the complaint. Use placeholders like [নাম] / [Name] if missing.
Plain text only, no markdown."""


def _fallback_letter(c: Complaint, state: dict[str, Any], *, bn: bool) -> str:
    filed = state["started_at"][:10]
    days = state["window_days"] - state["days_left"]
    summary = (c.draft_md or "").replace("**", "").strip()[:400]
    if bn:
        return (
            "বরাবর\nমহাপরিচালক, জনশক্তি কর্মসংস্থান ও প্রশিক্ষণ ব্যুরো (BMET)\nকাকরাইল, ঢাকা\n\n"
            f"বিষয়: অভিযোগ নং {c.id[:8]} — দ্রুত পদক্ষেপের জন্য তাগাদা\n\n"
            f"জনাব,\nআমি গত {filed} তারিখে {c.channel} চ্যানেলে একটি অভিযোগ দাখিল করেছিলাম। "
            f"আজ পর্যন্ত প্রায় {days} দিন পার হলেও কোনো জবাব বা শুনানির তারিখ পাইনি।\n\n"
            f"অভিযোগের সংক্ষেপ:\n{summary}\n\n"
            "অনুগ্রহ করে আগামী ৭ দিনের মধ্যে শুনানির তারিখ বা লিখিত জবাব দিয়ে বাধিত করবেন।\n\n"
            "বিনীত\n[নাম]\n[পাসপোর্ট নম্বর]\n[মোবাইল]"
        )
    return (
        "To\nThe Director General, Bureau of Manpower, Employment and Training (BMET)\nKakrail, Dhaka\n\n"
        f"Subject: Follow-up on complaint ref {c.id[:8]}\n\n"
        f"Dear Sir/Madam,\nI filed a complaint through {c.channel} on {filed}. About {days} days have passed without a reply or hearing date.\n\n"
        f"Summary of the complaint:\n{summary}\n\n"
        "I kindly request a hearing date or a written response within 7 days.\n\n"
        "Sincerely,\n[Name]\n[Passport number]\n[Mobile]"
    )


def draft_followup_letter(db: Session, c: Complaint, *, bn: bool = True) -> dict[str, Any]:
    from app.llm.provider import get_llm

    state = followup_state(c)
    lang = "Bangla (বাংলা)" if bn else "English"
    lic, agency_name = complaint_agency(c)
    context = {
        "complaint_ref": c.id[:8],
        "channel": c.channel,
        "status": c.status.value,
        "filed_or_started_on": state["started_at"][:10],
        "days_elapsed": state["window_days"] - state["days_left"],
        "agency_name": agency_name,
        "agency_license": lic,
        "complaint_text": (c.draft_md or "")[:2500],
        "ngo_notes": c.ngo_notes,
    }
    source = "llm"
    try:
        text = get_llm().invoke(FOLLOWUP_SYSTEM.format(lang=lang), json.dumps(context, ensure_ascii=False)).strip()
        if len(text) < 80:
            raise ValueError("letter too short")
    except Exception as e:
        logger.warning("follow-up letter LLM failed, using template: %s", e)
        text = _fallback_letter(c, state, bn=bn)
        source = "template"
    meta = dict(c.meta or {})
    letters = list(meta.get("followup_letters") or [])
    letters.append({"at": datetime.now(timezone.utc).isoformat(), "lang": "bn" if bn else "en", "text": text, "source": source})
    meta["followup_letters"] = letters[-5:]
    c.meta = meta
    log = list(c.action_log or [])
    log.append({"at": datetime.now(timezone.utc).isoformat(), "actor_id": None, "action": "followup_letter", "note": source})
    c.action_log = log
    db.commit()
    return {"text": text, "source": source, "followup": state}


def build_complaint_pack(db: Session, c: Complaint) -> bytes:
    from app.services.storage import download_encrypted

    state = followup_state(c)
    meta = c.meta or {}
    lic, agency_name = complaint_agency(c)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        header = [
            f"# Complaint {c.id}",
            f"Channel: {c.channel}",
            f"Status: {c.status.value}",
            f"Created: {c.created_at.isoformat() if c.created_at else '-'}",
            f"Agency: {agency_name or '-'} ({lic or 'no RL'})",
            f"Follow-up stage: {state['label_en']} — due {state['due_at'][:10]}",
            "",
            (c.draft_md or ""),
        ]
        if c.ngo_notes:
            header += ["", "## NGO notes", c.ngo_notes]
        zf.writestr("01_complaint.md", "\n".join(header))
        timeline = [
            f"{e.get('at', '')}  {e.get('action', '')}  {e.get('note') or ''}" for e in (c.action_log or [])
        ]
        zf.writestr("02_timeline.txt", "\n".join(timeline) or "No actions recorded yet.")
        for i, letter in enumerate(meta.get("followup_letters") or [], start=1):
            zf.writestr(f"03_followup_letter_{i}_{letter.get('lang', 'bn')}.txt", letter.get("text", ""))
        manifest = []
        ids = meta.get("evidence_ids") or []
        files = db.query(EvidenceFile).filter(EvidenceFile.id.in_(ids)).all() if ids else []
        for ev in files:
            name = ev.storage_key.rsplit("/", 1)[-1]
            entry = {"id": ev.id, "file": name, "sha256": ev.sha256, "type": ev.file_type, "included": False}
            try:
                zf.writestr(f"evidence/{name}", download_encrypted(ev.storage_key))
                entry["included"] = True
            except Exception as e:
                logger.warning("pack: evidence %s unavailable: %s", ev.id, e)
            manifest.append(entry)
        zf.writestr("evidence/manifest.json", json.dumps(manifest, indent=2, ensure_ascii=False))
        zf.writestr(
            "README.txt",
            "ProbashiSathi complaint pack.\nSHA-256 hashes in evidence/manifest.json prove files were not changed after upload.\n"
            f"Generated: {datetime.now(timezone.utc).isoformat()}\nApp: {get_settings().frontend_url}",
        )
    return buf.getvalue()
