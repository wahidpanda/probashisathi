# ProbashiSathi · প্রবাসী সাথী

[![CI](https://github.com/wahidpanda/probashisathi/actions/workflows/ci.yml/badge.svg)](https://github.com/wahidpanda/probashisathi/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Bangla-first AI companion for Bangladeshi migrant workers** — screen recruitment fees and contracts, ask questions in Bangla with official law citations, keep encrypted evidence, track wages, and draft complaints.

| | |
|---|---|
| **Web app** | https://frontend-brown-seven-c8g6b8lmpv.vercel.app |
| **API** | https://probashisathi-api.onrender.com |
| **Health** | https://probashisathi-api.onrender.com/health |

> This product is **not legal advice**. In an emergency call **999** or Probashi Bandhu **16135**.

---

## Why ProbashiSathi?

Migrant workers often face unclear fees, risky contracts, and weak documentation when things go wrong. ProbashiSathi meets them in **Bangla**, compares situations to **BMET / Overseas Employment rules**, and helps preserve **evidence** if they later file with BMET, OEP, or an NGO.

**Primary users:** workers abroad, families at home, NGOs and advocates.

---

## Features

| Area | What you get |
|------|----------------|
| **AI chat** | Bangla/English Q&A with LangGraph agent + law references (RAG) |
| **Offer & fee screening** | Rule engine flags excessive fees and red flags |
| **Laws library** | Searchable BMET / OEM Act summaries |
| **Evidence vault** | Encrypted upload of contracts and photos (when storage configured) |
| **Wage ledger** | Track expected vs received pay by period |
| **Complaint drafts** | AI-assisted complaint text (human review before filing) |
| **Telegram** | Same agent via bot + optional account linking |
| **PWA** | Installable web app, BN/EN UI |

---

## Architecture

Production runs on a **free-tier-friendly** split: Vercel (frontend), Render (API), Supabase (Postgres + `pgvector`).

```mermaid
flowchart LR
  User["Worker / family\nWeb PWA"] --> Vercel["Vercel\nNext.js 15"]
  TG["Telegram"] --> Render["Render\nFastAPI + LangGraph"]
  Vercel -->|REST JWT| Render
  Render --> Supabase[(Supabase Postgres)]
  Render --> LLM["OpenRouter / Gemini / Groq"]
```

- **Nightly DB backups:** GitHub Actions → `pg_dump` artifact (90 days).  
- **CI:** `pytest` + agent eval gate on every push to `main`.

Details: [DEPLOY.md](./DEPLOY.md)

---

## Tech stack

| Layer | Stack |
|-------|--------|
| Frontend | Next.js 15, React 19, Tailwind, PWA, Framer Motion |
| Backend | FastAPI, SQLAlchemy, LangGraph, Celery (optional) |
| Data | Supabase PostgreSQL, pgvector |
| Auth | Email magic link + 6-digit code, JWT, NGO login |
| LLM | OpenRouter (default), Gemini, Groq via unified provider |

---

## Repository layout

```
probashisathi/
├── frontend/          # Next.js app (deploy root on Vercel)
├── backend/           # FastAPI + agents + rules + RAG
├── supabase/setup.sql # Schema bootstrap
├── render.yaml        # Render Blueprint (API)
├── scripts/           # Local tunnels, provision, Telegram webhook
├── docs/TELEGRAM_BN.md
└── .github/workflows/ # CI, nightly backup, optional Vercel deploy
```

---

## Local development

**Prerequisites:** Node 20+, Python 3.11+, Supabase project (or Docker Postgres).

```bash
# 1. Env (never commit secrets)
cp .env.example .env
cp frontend/.env.local.example frontend/.env.local

# 2. Database — run supabase/setup.sql in Supabase SQL Editor

# 3. API
cd backend && py -3.11 -m pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001

# 4. Web
cd frontend && npm install && npm run dev
```

| URL | Purpose |
|-----|---------|
| http://localhost:3000 | Landing |
| http://localhost:3000/hub | App hub |
| http://localhost:8001/health | API health |
| http://localhost:3000/login | Magic-link login |

Optional full stack: `docker compose up` (Postgres, Redis, MinIO).

---

## Production environment

| Host | Variables |
|------|-----------|
| **Render** | `DATABASE_URL`, `SECRET_KEY`, `ENCRYPTION_KEY`, `OPENROUTER_API_KEY`, `FRONTEND_URL`, `API_PUBLIC_URL`, Telegram optional |
| **Vercel** | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| **GitHub Secrets** | `DATABASE_URL` (session pooler `:5432` for backups) |

Provision helper (reads local `.env` only):

```powershell
.\scripts\provision-production.ps1
```

---

## Testing

```bash
cd backend
pytest -q
python evals/run.py
```

---

## Security & privacy

- Secrets stay in `.env` / host dashboards — see [.gitignore](./.gitignore).  
- Evidence paths use Fernet-style encryption when `ENCRYPTION_KEY` is set.  
- Rotate keys if they are ever exposed in chat or logs.

Generate production keys:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

---

## Telegram

Bangla guide: [docs/TELEGRAM_BN.md](./docs/TELEGRAM_BN.md)

After deploy, set `API_PUBLIC_URL` and run:

```powershell
.\scripts\set-telegram-webhook.ps1
```

---

## Roadmap (community)

- [ ] Vercel ↔ GitHub auto-deploy (connect repo in Vercel dashboard)  
- [ ] Custom domain + Render `FRONTEND_URL` update  
- [ ] Object storage for evidence on production (S3/MinIO)  
- [ ] NGO dashboard hardening  

---

## Contributing

Issues and PRs welcome on `main`. Run `pytest` before submitting. Keep changes focused; do not commit `.env` files.

---

## Acknowledgements

Built for Bangladeshi migrant workers and their families. Law corpus and rules are pointers to official sources — always verify with BMET/OEP and qualified advisers.

**ProbashiSathi** — নিরাপদ বিদেশ যাত্রার ডিজিটাল সঙ্গী.