# ProbashiSathi

Bangla-first digital companion for Bangladeshi migrant workers: offer/fee screening, AI chat with official law citations, evidence vault, wage ledger, and complaint drafts.

**Live stack (free tier):** [Vercel](https://vercel.com) (web) + [Render](https://render.com) (API) + [Supabase](https://supabase.com) (Postgres).

---

## Architecture

```mermaid
flowchart TB
  subgraph clients["Users"]
    Web["Web PWA\nNext.js"]
    TG["Telegram bot"]
  end

  subgraph vercel["Vercel (free)"]
    Web
  end

  subgraph render["Render (free)"]
    API["FastAPI\nLangGraph agent"]
  end

  subgraph supabase["Supabase (free)"]
    DB[(Postgres + pgvector)]
  end

  subgraph external["External"]
    OR["OpenRouter / Gemini / Groq"]
  end

  Web -->|"HTTPS REST\nNEXT_PUBLIC_API_URL"| API
  TG -->|"webhook /bots/telegram"| API
  API --> DB
  API --> OR
```

Nightly **database dumps** run in **GitHub Actions** (artifact storage, 90 days). See [DEPLOY.md](./DEPLOY.md).

---

## Repository layout

| Path | Purpose |
|------|---------|
| `frontend/` | Next.js 15 app (Bangla/EN, PWA) |
| `backend/` | FastAPI, auth, chat agent, uploads |
| `supabase/setup.sql` | DB schema + extensions |
| `render.yaml` | Render Blueprint for API |
| `.github/workflows/` | CI + nightly `pg_dump` |
| `DEPLOY.md` | Step-by-step production setup |

---

## Local development

1. **Supabase** (or `docker compose up postgres`) and run `supabase/setup.sql`.
2. Copy env templates — **never commit real keys**:

```bash
cp .env.example .env
cp frontend/.env.local.example frontend/.env.local
```

3. **API** (from repo root):

```bash
cd backend
py -3.11 -m pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

4. **Web**:

```bash
cd frontend
npm install
npm run dev
```

- Landing: http://localhost:3000  
- Hub: http://localhost:3000/hub  
- Health: http://localhost:8001/health  

Optional: `docker compose up` for Postgres, Redis, MinIO locally.

---

## Production deploy

Full checklist: **[DEPLOY.md](./DEPLOY.md)** (Supabase → Render API → Vercel web → GitHub backup secret).

Quick env mapping:

| Where | Key | Purpose |
|-------|-----|---------|
| Render | `DATABASE_URL`, `SECRET_KEY`, `ENCRYPTION_KEY`, `OPENROUTER_API_KEY`, `FRONTEND_URL`, `API_PUBLIC_URL` | API |
| Vercel | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_*` | Browser |
| GitHub Actions | `DATABASE_URL` (direct `5432`) | Nightly backup |

---

## Tests

```bash
cd backend && pytest -q
cd backend && py -3.11 evals/run.py
```

CI runs these on push/PR to `main`.

---

## Security

- API keys and DB passwords live only in host env / GitHub **Secrets** — see `.gitignore`.
- Generate production keys:

```bash
python -c "import secrets; print(secrets.token_hex(32))"   # SECRET_KEY
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"  # ENCRYPTION_KEY
```

This is **not legal advice**. Emergencies: **999** or Probashi Bandhu **16135**.

---

## Docs

- Telegram (Bangla): [docs/TELEGRAM_BN.md](docs/TELEGRAM_BN.md)
- Production Caddy example: [deploy/Caddyfile.example](deploy/Caddyfile.example)