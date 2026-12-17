import logging
from typing import Any

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from langchain_openai import ChatOpenAI

from app.config import get_settings
from app.services.redact import redact_pii

logger = logging.getLogger(__name__)


class LLMProvider:
    """OpenRouter (primary when configured), Gemini, Groq fallbacks."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self._models: dict[str, BaseChatModel | None] = {}

    def _resolve_order(self) -> list[str]:
        p = self.settings.llm_provider.strip().lower()
        if p == "auto":
            if self.settings.openrouter_api_key:
                return ["openrouter", "gemini", "groq"]
            if self.settings.google_api_key:
                return ["gemini", "openrouter", "groq"]
            return ["groq", "openrouter", "gemini"]
        if p in ("openrouter", "gemini", "groq"):
            rest = [x for x in ("openrouter", "gemini", "groq") if x != p]
            return [p, *rest]
        if self.settings.openrouter_api_key:
            return ["openrouter", "gemini", "groq"]
        return ["gemini", "groq", "openrouter"]

    def _build_openrouter(self) -> BaseChatModel | None:
        if not self.settings.openrouter_api_key:
            return None
        headers: dict[str, str] = {"X-Title": "ProbashiSathi"}
        if self.settings.frontend_url:
            headers["HTTP-Referer"] = self.settings.frontend_url
        return ChatOpenAI(
            model=self.settings.openrouter_model,
            api_key=self.settings.openrouter_api_key,
            base_url=self.settings.openrouter_base_url,
            temperature=0.2,
            default_headers=headers,
        )

    def _build_gemini(self) -> BaseChatModel | None:
        if not self.settings.google_api_key:
            return None
        return ChatGoogleGenerativeAI(
            model=self.settings.gemini_model,
            google_api_key=self.settings.google_api_key,
            temperature=0.2,
        )

    def _build_groq(self) -> BaseChatModel | None:
        if not self.settings.groq_api_key:
            return None
        return ChatGroq(
            model=self.settings.groq_model,
            groq_api_key=self.settings.groq_api_key,
            temperature=0.2,
        )

    def _get(self, name: str) -> BaseChatModel | None:
        if name not in self._models:
            builders = {
                "openrouter": self._build_openrouter,
                "gemini": self._build_gemini,
                "groq": self._build_groq,
            }
            self._models[name] = builders[name]()
        return self._models[name]

    @property
    def primary(self) -> BaseChatModel | None:
        for name in self._resolve_order():
            llm = self._get(name)
            if llm is not None:
                return llm
        return None

    def invoke(self, system: str, user: str, *, redact: bool = True, fast: bool = False) -> str:
        user_text = redact_pii(user) if redact else user
        messages = [SystemMessage(content=system), HumanMessage(content=user_text)]
        last_err: Exception | None = None
        order = self._resolve_order()
        if fast and self.settings.openrouter_api_key and "openrouter" in order:
            order = ["openrouter"] + [x for x in order if x != "openrouter"]
        for name in order:
            llm = self._get(name)
            if llm is None:
                continue
            if fast and name == "openrouter" and self.settings.openrouter_model_fast:
                llm = ChatOpenAI(
                    model=self.settings.openrouter_model_fast,
                    api_key=self.settings.openrouter_api_key,
                    base_url=self.settings.openrouter_base_url,
                    temperature=0.2,
                    default_headers={"X-Title": "ProbashiSathi"},
                )
            try:
                resp = llm.invoke(messages)
                return str(resp.content)
            except Exception as e:
                logger.warning("LLM %s failed: %s", name, e)
                last_err = e
        if last_err:
            raise last_err
        raise RuntimeError(
            "No LLM configured (set OPENROUTER_API_KEY, GOOGLE_API_KEY, or GROQ_API_KEY)"
        )

    def invoke_json(self, system: str, user: str) -> dict[str, Any]:
        import json

        raw = self.invoke(system + "\nRespond with valid JSON only.", user)
        raw = raw.strip()
        if raw.startswith("```"):
            raw = raw.split("```", 2)[1]
            if raw.startswith("json"):
                raw = raw[4:]
        return json.loads(raw)


_llm: LLMProvider | None = None


def get_llm() -> LLMProvider:
    global _llm
    if _llm is None:
        _llm = LLMProvider()
    return _llm