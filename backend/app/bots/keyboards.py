from app.config import get_settings

settings = get_settings()


def main_menu_keyboard() -> dict:
    return {
        "inline_keyboard": [
            [{"text": "১. আইন ও পরামর্শ", "callback_data": "svc:law"}],
            [{"text": "২. চুক্তি/অফার দেখুন", "callback_data": "svc:offer"}],
            [{"text": "৩. সাপ্তাহিক চেক-ইন", "callback_data": "svc:checkin"}],
            [
                {"text": "৪. ফাইল আপলোড", "callback_data": "svc:upload"},
                {"text": "৫. জরুরি", "callback_data": "svc:emergency"},
            ],
            [{"text": "☰ মেনু আবার", "callback_data": "svc:menu"}],
        ]
    }


def upload_links_text() -> str:
    base = settings.frontend_url.rstrip("/")
    return (
        f"নিরাপদ আপলোড (ওয়েবে লগইন থাকতে হবে):\n"
        f"• প্রমাণ: {base}/evidence\n"
        f"• চুক্তি: {base}/contract\n\n"
        f"Secure upload (web login required):\n"
        f"• Evidence: {base}/evidence\n"
        f"• Contract: {base}/contract"
    )