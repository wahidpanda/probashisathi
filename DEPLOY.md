# Production deploy (free tier)

Recommended stack: **Vercel** (Next.js) + **Render** (FastAPI API) + **Supabase** (Postgres). All have usable free tiers for a public MVP.

## Live instance (reference)

| Service | URL |
|---------|-----|
| Web | https://frontend-brown-seven-c8g6b8lmpv.vercel.app |
| API | https://probashisathi-api.onrender.com |
| GitHub | https://github.com/wahidpanda/probashisathi |

Render `FRONTEND_URL` must match the Vercel production URL (no trailing slash). Telegram webhook: `https://probashisathi-api.onrender.com/bots/telegram`.

## Quick provision (from your PC)

After `.env` is filled (local only, never commit):

```powershell
cd D:\Project\idea\probashisathi
.\scripts\provision-production.ps1
```

- Sets **GitHub** `DATABASE_URL` secret (Supabase direct `:5432` for nightly backups).
- If you add **`RENDER_API_KEY`** (Render → Account Settings → API Keys) to `.env`, creates/updates the **Render** web service via API.
- If you add **`VERCEL_TOKEN`** (+ org/project id after first import), deploys **Vercel** from CLI.

One-click links (sign in with GitHub if prompted):

- **Render Blueprint:** https://render.com/deploy?repo=https://github.com/wahidpanda/probashisathi  
- **Vercel import (root `frontend`):** https://vercel.com/new/import?s=https://github.com/wahidpanda/probashisathi&rootDirectory=frontend  

---

## 1. Supabase (database)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** → run `supabase/setup.sql`.
3. **Settings → Database**:
   - **Connection string → Direct** (port `5432`) → copy for `DATABASE_URL` (API) and GitHub backup secret.
   - **Transaction pooler** (port `6543`) works for the API at runtime; **backups must use direct** `5432`.
4. URL-encode special characters in the password (`@`, `#`, etc.).

## 2. Render (API)

1. Push this repo to GitHub (see README).
2. [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint** → connect repo → use `render.yaml`.
3. Set **sync: false** env vars in the dashboard:

| Variable | Example |
|----------|---------|
| `DATABASE_URL` | `postgresql+psycopg://postgres:...@db..supabase.co:5432/postgres` or pooler `6543` |
| `FRONTEND_URL` | `https://your-app.vercel.app` |
| `API_PUBLIC_URL` | `https://probashisathi-api.onrender.com` |
| `ENCRYPTION_KEY` | Fernet key (`python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`) |
| `OPENROUTER_API_KEY` | from [openrouter.ai](https://openrouter.ai) |
| `CORS_ORIGINS` | optional extra origins, comma-separated |

4. Deploy. Note the public URL → use as `API_PUBLIC_URL` and `NEXT_PUBLIC_API_URL` on Vercel.

**Free tier:** service sleeps after inactivity; first request may take ~30s (cold start).

## 3. Vercel (frontend)

1. [vercel.com](https://vercel.com) → **Add New Project** → import GitHub repo.
2. **Root Directory:** `frontend`
3. **Environment variables:**

| Name | Value |
|------|--------|
| `NEXT_PUBLIC_API_URL` | `https://probashisathi-api.onrender.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |

4. Deploy. Copy the production URL → set Render `FRONTEND_URL` to that URL (no trailing slash).

## 4. GitHub Actions — nightly DB snapshot

1. Repo → **Settings → Secrets and variables → Actions** → **New repository secret**:
   - `DATABASE_URL` = Supabase **direct** connection string (`postgresql://` or `postgresql+psycopg://`, port **5432**).
2. Workflow `.github/workflows/nightly-db-backup.yml` runs daily and stores `*.sql.gz` as a **90-day artifact**.
3. Manual run: **Actions → Nightly database backup → Run workflow**.

## 5. Telegram (optional)

1. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` on Render.
2. `API_PUBLIC_URL` must be HTTPS (Render URL).
3. From your machine (after env is set): `.\scripts\set-telegram-webhook.ps1`

## 6. Post-deploy checks

- `https://<api>/health` → `status: healthy`, `database: connected`
- Open Vercel URL → `/login` → magic link / code
- `/chat` → Bangla question → answer with law citations

## Secrets checklist (never commit)

- `.env`, `frontend/.env.local`
- `SECRET_KEY`, `ENCRYPTION_KEY`, `OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`
- Supabase **database password** and **service role** keys (backend uses DB URL only today)