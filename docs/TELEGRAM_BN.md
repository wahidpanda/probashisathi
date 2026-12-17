# টেলিগ্রাম বট — সংযোগ | Banglish | English

বট: **[t.me/ProbashiSathi_Bot](https://t.me/ProbashiSathi_Bot)**

বাংলা, Banglish (Roman Bangla), আর English — **সব ভাষায়** মেসেজ করতে পারবেন।

---

## ধাপ ১ — API চালু | Run API

| বাংলা | Banglish | English |
|--------|----------|---------|
| ব্যাকএন্ড চালু করুন পোর্ট ৮০০০ | `backend` folder e API port 8000 e chalu korun | Start the API on port **8000** |

```powershell
cd D:\Project\idea\probashisathi\backend
py -3.11 -m uvicorn app.main:app --reload --port 8000
```

---

## ধাপ ২ — HTTPS টানেল | Tunnel (Cloudflare + Telegram)

| বাংলা | Banglish | English |
|--------|----------|---------|
| Cloudflare দিয়ে সবার জন্য লিংক; Telegram-এর জন্য আলাদা HTTPS | Cloudflare diye link; Telegram er jonno alada HTTPS | Public HTTPS for API + Telegram webhook |

**Cloudflare (ইন্সটল একবার)** / Install once:

```powershell
winget install Cloudflare.cloudflared
.\scripts\start-cloudflare-tunnel.ps1
```

`.env`-এ `CLOUDFLARE_TUNNEL_URL=https://....trycloudflare.com` বসান (ব্রাউজার টেস্ট)।

**গুরুত্বপূর্ণ:** Telegram অনেক সময় quick `*.trycloudflare.com` **চিনতে পারে না** (`Failed to resolve host`)। তখন webhook-এর জন্য:

```powershell
.\scripts\start-localtunnel.ps1
```

যে `https://....loca.lt` দেখায়, `.env`-এ `API_PUBLIC_URL` হিসেবে বসান। (বিকল্প: ngrok authtoken, বা Cloudflare **named tunnel** + নিজের ডোমেইন।)

---

## ধাপ ৩ — Webhook | Webhook register

| বাংলা | Banglish | English |
|--------|----------|---------|
| বটকে বলুন আপডেট কোথায় পাঠাবে | Bot ke bolen update kothay pathaben | Tell Telegram where to send updates |

```powershell
cd D:\Project\idea\probashisathi
.\scripts\set-telegram-webhook.ps1
```

`"ok": true` দেখলে ঠিক আছে / If `"ok": true` you're good.

---

## ধাপ ৪ — লগইন (টেলিগ্রামেই, ওয়েব লাগে না) | Login in Telegram

| বাংলা | Banglish | English |
|--------|----------|---------|
| `/login email` → বট ৬ অঙ্ক কোড দেয় → কোড পাঠান | `/login email` → bot 6 digit → pathan | `/login email` → send 6-digit code |

1. [t.me/ProbashiSathi_Bot](https://t.me/ProbashiSathi_Bot) খুলুন  
2. লিখুন: `/login apnar@gmail.com`  
3. বট যে **৬ সংখ্যা** দেবে, শুধু সেটা reply করুন (বা `/code 123456`)

**ওয়েব ইউজার (ঐচ্ছিক):** ওয়েব লগইন → লিংক কোড → `/link কোড`

---

## ধাপ ৫ — চ্যাট | Chat

| বাংলা | Banglish | English |
|--------|----------|---------|
| এজেন্সি ফি ঠিক কি? | agency 5 lakh taka — thik? | Is this agency fee legal? |
| visit visa te kaaj? | visit visa te kaaj kora jay? | Can I work on visit visa? |

উদাহরণ মেসেজ / Example messages — যেকোনো ভাষায় / any of the three styles.

---

## `.env` (ইতিমধ্যে ঠিক থাকলে ধাপ ৩–৫)

```env
TELEGRAM_BOT_TOKEN=...   # BotFather (চ্যাটে share করবেন না)
TELEGRAM_WEBHOOK_SECRET=...
API_PUBLIC_URL=https://....ngrok-free.app
```

---

## সমস্যা | Troubleshooting

| সমস্যা Problem | সমাধান Fix |
|----------------|------------|
| বট চুপ / Bot silent | API + ngrok চালু? `getWebhookInfo` |
| 403 secret | `.env` secret = setWebhook `secret_token` |
| লিংক fail | ২৪ ঘণ্টার মধ্যে কোড; web login আছে কি? |

---

## মোট কয়টি ধাপ? | How many steps?

**৫টি:** API → ngrok → webhook → `/link` → chat  
**5 steps:** API → tunnel → webhook → link → message