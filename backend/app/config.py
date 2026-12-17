from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    app_env: str = "development"
    secret_key: str = "dev-secret-change-in-production"
    encryption_key: str = ""
    frontend_url: str = "http://localhost:3000"
    """Comma-separated extra CORS origins (e.g. Vercel preview URLs)."""
    cors_origins: str = ""
    api_public_url: str = "http://localhost:8000"

    database_url: str = "postgresql+psycopg://probashisathi:probashisathi@localhost:5432/probashisathi"
    redis_url: str = "redis://localhost:6379/0"

    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket: str = "evidence"
    minio_secure: bool = False

    # openrouter | gemini | groq | auto (openrouter if key set, else gemini)
    llm_provider: str = "auto"
    openrouter_api_key: str = ""
    openrouter_model: str = "google/gemma-4-31b-it:free"
    """Comma-separated OpenRouter fallbacks tried server-side when the primary is rate-limited (max 2)."""
    openrouter_fallback_models: str = "meta-llama/llama-3.3-70b-instruct"
    """Faster/cheaper model for Telegram and quick replies (optional; empty = same chain)."""
    openrouter_model_fast: str = ""
    llm_timeout_seconds: float = 30.0
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    google_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    langchain_tracing_v2: bool = False
    langchain_api_key: str = ""
    langchain_project: str = "probashisathi"

    telegram_bot_token: str = ""
    telegram_bot_username: str = "ProbashiSathi_Bot"
    telegram_webhook_secret: str = ""

    magic_link_expire_minutes: int = 30
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 10080

    sentry_dsn: str = ""

    """Shared secret for scheduled jobs (GitHub Actions cron → /internal/*)."""
    cron_secret: str = ""


@lru_cache
def get_settings() -> Settings:
    return Settings()