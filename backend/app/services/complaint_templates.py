"""Static complaint templates (BN / EN snippets)."""

TEMPLATES = [
    {
        "key": "unpaid_wage",
        "title_bn": "বেতন / মজুরি বকেয়া",
        "title_en": "Unpaid wages",
        "body_bn": (
            "**বিষয়:** মজুরি বকেয়া\n\n"
            "• নিয়োগকারী/এজেন্সি:\n"
            "• দেশ ও ঠিকানা:\n"
            "• চুক্তিতে বেতন:\n"
            "• বকেয়া মাস/টাকার পরিমাণ:\n"
            "• শেষ পেমেন্টের তারিখ:\n"
            "• প্রমাণ (পে-স্লিপ, ব্যাংক, চ্যাট):\n"
        ),
        "body_en": (
            "**Subject:** Unpaid wages\n\n"
            "• Employer/agency:\n"
            "• Country & address:\n"
            "• Contract wage:\n"
            "• Amount/months owed:\n"
            "• Last payment date:\n"
            "• Evidence (payslip, bank, chat):\n"
        ),
        "channel": "OEP",
    },
    {
        "key": "illegal_fee",
        "title_bn": "অবৈধ ফি / জব্রদখল",
        "title_en": "Illegal fees / overcharging",
        "body_bn": (
            "**বিষয়:** অবৈধ ফি বা চুক্তির বাইরে টাকা\n\n"
            "• কোন ফি চাওয়া হয়েছে:\n"
            "• চুক্তিতে কী লেখা:\n"
            "• রসিদ / ট্রান্সফার প্রমাণ:\n"
            "• এজেন্সি লাইসেন্স (জানা থাকলে):\n"
        ),
        "body_en": (
            "**Subject:** Illegal fees\n\n"
            "• Fee demanded:\n"
            "• What contract says:\n"
            "• Receipt / transfer proof:\n"
            "• Agency license if known:\n"
        ),
        "channel": "BMET",
    },
    {
        "key": "contract_breach",
        "title_bn": "চুক্তি ভঙ্গ / কাজ বদল",
        "title_en": "Contract breach / job change",
        "body_bn": (
            "**বিষয়:** চুক্তির কাজ/বেতন/শর্ত বদল\n\n"
            "• চুক্তির পদবি ও বেতন:\n"
            "• বর্তমান কাজ:\n"
            "• কখন থেকে বদলেছে:\n"
            "• প্রমাণ (অফার লেটার, ছবি):\n"
        ),
        "body_en": (
            "**Subject:** Contract breach\n\n"
            "• Contract role & wage:\n"
            "• Current job:\n"
            "• Since when:\n"
            "• Evidence (offer letter, photos):\n"
        ),
        "channel": "OEP",
    },
    {
        "key": "harassment",
        "title_bn": "নির্যাতন / হুমকি",
        "title_en": "Harassment / threats",
        "body_bn": (
            "**বিষয়:** নির্যাতন, হুমকি বা পাসপোর্ট আটক\n\n"
            "• কী হয়েছে (তারিখসহ):\n"
            "• কে জড়িত:\n"
            "• জরুরি কি নিরাপদ:\n"
            "• প্রমাণ (ছবি, অডিও, সাক্ষী):\n"
        ),
        "body_en": (
            "**Subject:** Harassment / passport withheld\n\n"
            "• What happened (dates):\n"
            "• Who involved:\n"
            "• Are you safe now:\n"
            "• Evidence (photo, audio, witness):\n"
        ),
        "channel": "OEP",
    },
]

LEGAL_NOTICE_BN = (
    "⚠️ **সতর্কতা:** মিথ্যা বা উদ্দেশ্যপ্রণোদিত অভিযোগ আইনগত জটিলতা তৈরি করতে পারে। "
    "সঠিক তথ্য ও প্রমাণ ছাড়া জমা দেবেন না। আপনার এনজিও ও প্রবাসী সাথী শুধু আপনাকে "
    "সহায়তা করবে — এটি আইনি রায় নয়।"
)
LEGAL_NOTICE_EN = (
    "⚠️ **Warning:** False or malicious complaints may have legal consequences. "
    "Only submit truthful information with evidence. Your NGO and ProbashiSathi assist you — "
    "this is not a court ruling."
)