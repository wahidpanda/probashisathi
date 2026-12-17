import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.routes import auth, cases, chat, checks, complaints, health, internal, laws, ngo, uploads
from app.bots import telegram as telegram_bot
from app.config import get_settings
from app.db.session import init_db

logger = logging.getLogger(__name__)
settings = get_settings()

if settings.sentry_dsn:
    try:
        import sentry_sdk

        sentry_sdk.init(dsn=settings.sentry_dsn, traces_sample_rate=0.1)
    except Exception:
        pass

if settings.langchain_tracing_v2 and settings.langchain_api_key:
    os.environ.setdefault("LANGCHAIN_TRACING_V2", "true")
    os.environ.setdefault("LANGCHAIN_API_KEY", settings.langchain_api_key)
    os.environ.setdefault("LANGCHAIN_PROJECT", settings.langchain_project)

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="ProbashiSathi API", version="0.1.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

_cors = {settings.frontend_url.rstrip("/"), "http://localhost:3000"}
for origin in settings.cors_origins.split(","):
    o = origin.strip().rstrip("/")
    if o:
        _cors.add(o)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(_cors),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(laws.router, prefix="/laws", tags=["laws"])
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(uploads.router, prefix="/uploads", tags=["uploads"])
app.include_router(cases.router, prefix="/cases", tags=["cases"])
app.include_router(complaints.router, prefix="/complaints", tags=["complaints"])
app.include_router(ngo.router, prefix="/ngo", tags=["ngo"])
app.include_router(checks.router, prefix="/checks", tags=["checks"])
app.include_router(internal.router, prefix="/internal", tags=["internal"])
app.include_router(telegram_bot.router, prefix="/bots", tags=["bots"])


@app.on_event("startup")
def on_startup() -> None:
    app.state.db_ready = False
    try:
        init_db()
        app.state.db_ready = True
    except Exception as e:
        logger.error(
            "Database init failed (chat/auth need Supabase; check DATABASE_URL, password, IPv4 pooler): %s",
            e,
        )


@app.get("/")
def root():
    return {"service": "ProbashiSathi", "status": "ok"}