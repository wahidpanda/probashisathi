"""Telegram bot copy: বাংলা + Banglish + English (one message)."""

from app.config import get_settings

settings = get_settings()


def _tri(bn: str, banglish: str, en: str) -> str:
    return f"{bn}\n\n— Banglish —\n{banglish}\n\n— English —\n{en}"


MSG_GREET_ASK_EMAIL = _tri(
    "স্বাগতম প্রবাসী সাথীতে! আমি আপনার কথোপকথন সহকারী।\n\n"
    "শুরু করতে **ইমেইল** লিখুন (উদাহরণ: naam@gmail.com)।\n"
    "ইমেইল না দিলে অন্য কিছু বুঝব না।",
    "Shagotom! Shuru korte **email** likhun (naam@gmail.com).\nEmail chara onno kichu parbo na.",
    "Welcome! Send your **email** first (e.g. name@gmail.com).\nI cannot proceed without it.",
)

MSG_NEED_EMAIL_FIRST = _tri(
    "আগে ইমেইল পাঠান। উদাহরণ: naam@gmail.com",
    "Age email pathan. Example: naam@gmail.com",
    "Please send your email first. Example: name@gmail.com",
)

MSG_OTP_FAIL = _tri(
    "কোড ভুল বা মেয়াদ শেষ। আবার /start দিন বা সঠিক ৬ সংখ্যা পাঠান।",
    "Code vul ba expired. /start abar ba 6 digit pathan.",
    "Wrong or expired code. Send /start or the correct 6-digit code.",
)

MSG_OTP_OK = _tri(
    "লগইন সফল! এখন স্বাভাবিকভাবে লিখে প্রশ্ন করুন — মেনু বাটনও ব্যবহার করতে পারেন।",
    "Login success! Ekhon normal chat korte paren — menu o ache.",
    "Logged in! Chat naturally or use the menu buttons.",
)

MSG_START = _tri(
    "প্রবাসী সাথীতে স্বাগতম।\n\n"
    "১) আগে ওয়েবে লগইন করুন — আপনার UID পাবেন\n"
    f"   {settings.frontend_url.rstrip('/')}/login\n"
    "২) এখানে: /login আপনার@email.com\n"
    "৩) ওয়েবের UID পাঠান (যেমন PS-ABC123)\n\n"
    "লগইনের পর মেনু বাটন দিয়ে সেবা নিন।",
    "ProbashiSathi te shagotom.\n\n"
    "1) Age web e login → UID nin\n"
    f"   {settings.frontend_url.rstrip('/')}/login\n"
    "2) Ekhane: /login apnar@email.com\n"
    "3) Web er UID pathan (PS-ABC123)\n\n"
    "Login er por menu button.",
    "Welcome to ProbashiSathi.\n\n"
    "1) Log in on the web first — get your UID\n"
    f"   {settings.frontend_url.rstrip('/')}/login\n"
    "2) Here: /login your@email.com\n"
    "3) Send your UID from the web (e.g. PS-ABC123)\n\n"
    "Then use the menu buttons.",
)


def fmt_uid_prompt(email: str) -> str:
    return _tri(
        f"ইমেইল `{email}` মিলেছে।\nওয়েব লগইন পেজে যে **UID** (যেমন PS-XXXXXX) আছে শুধু সেটা পাঠান।",
        f"Email `{email}` match.\nWeb login page theke **UID** (PS-XXXXXX) pathan.",
        f"Email `{email}` OK.\nSend your **UID** from the web login page (PS-XXXXXX).",
    )


MSG_LOGIN_BAD_EMAIL = _tri(
    "সঠিক ইমেইল দিন। উদাহরণ:\n/login naam@gmail.com",
    "Thik email din. Example:\n/login naam@gmail.com",
    "Valid email please. Example:\n/login name@gmail.com",
)

MSG_NEED_WEB = _tri(
    f"আগে ওয়েবে লগইন করুন (UID পাবেন):\n{settings.frontend_url.rstrip('/')}/login",
    f"Age web e login korun (UID):\n{settings.frontend_url.rstrip('/')}/login",
    f"Please log in on the web first:\n{settings.frontend_url.rstrip('/')}/login",
)

MSG_UID_FAIL = _tri(
    "UID ভুল বা ইমেইল মিলেনি। আবার /login email দিন।",
    "UID vul ba email mileni. Abar /login email din.",
    "Wrong UID or email mismatch. Try /login your@email.com again.",
)

MSG_SERVER_BUSY = _tri(
    "একটু সমস্যা হয়েছে। আবার /start দিন বা এক মিনিট পর চেষ্টা করুন।",
    "Somossa. Abar /start din ba 1 min pore try.",
    "Something went wrong. Send /start or try again in a minute.",
)

MSG_LINK_OK = _tri(
    "লিংক সফল। নিচের বাটন থেকে সেবা বেছে নিন।",
    "Link success. Nicher button theke service nin.",
    "Linked. Pick a service from the buttons below.",
)

MSG_LINK_FAIL = _tri(
    "ওয়েব লিংক কোড ভুল। ওয়েবে নতুন কোড নিন অথবা /login email → UID।",
    "Web link code vul. Notun code ba /login → UID.",
    "Invalid web link code. Use /login email → UID.",
)

MSG_NEED_LINK = _tri(
    "আগে লগইন:\n/login email@example.com → তারপর UID\n"
    f"ওয়েব: {settings.frontend_url.rstrip('/')}/login",
    "Age /login email → UID\n"
    f"Web: {settings.frontend_url.rstrip('/')}/login",
    "Sign in:\n/login email → UID\n"
    f"Web: {settings.frontend_url.rstrip('/')}/login",
)

MSG_CMD_HELP = _tri(
    "কমান্ড:\n/start — সাহায্য\n/login email — UID লিংক\n/link কোড — ওয়েব কোড (ঐচ্ছিক)",
    "Command:\n/start\n/login email\n/link code",
    "Commands:\n/start\n/login email\n/link web code (optional)",
)

MSG_READY = _tri(
    "আমি সাহায্য করতে প্রস্তুত। মেনু বাটন চাপুন।",
    "Help ready. Menu button chapun.",
    "Ready to help. Use the menu buttons.",
)


def fmt_welcome_back(name: str | None) -> str:
    who = name or "বন্ধু"
    return _tri(
        f"স্বাগতম {who}! কী সাহায্য লাগবে? মেনু থেকে বেছে নিন।",
        f"Welcome {who}! Menu theke nin.",
        f"Welcome {who}! Choose from the menu.",
    )