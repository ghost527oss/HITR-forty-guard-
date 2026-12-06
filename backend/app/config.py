"""Application configuration, loaded from environment / .env."""

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_name: str = "HITR"

    # CORS: comma-separated list of allowed browser origins. "*" allows any (not for production).
    # Env var: ALLOWED_ORIGINS
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000"

    # Rate limiting (per client IP, per minute). Env vars: RATE_LIMIT_ENABLED, RATE_LIMIT_PER_MINUTE,
    # RATE_LIMIT_HEAT_AREA_PER_MINUTE. Set TRUST_PROXY_HEADERS=true only behind a proxy you control
    # (Vercel, Render, Railway) so X-Forwarded-For can be believed.
    rate_limit_enabled: bool = True
    rate_limit_per_minute: int = 120
    rate_limit_heat_area_per_minute: int = 10
    trust_proxy_headers: bool = False

    # Reject request bodies larger than this many bytes (413).
    max_body_bytes: int = 65536

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    # FortyGuard Temperature API
    # Vercel env var: FORTYGUARD_API_KEY
    fortyguard_api_key: str = ""

    @field_validator("fortyguard_api_key", mode="before")
    @classmethod
    def _strip_key(cls, v):
        if isinstance(v, str):
            return v.strip().strip('"').strip("'")
        return v or ""

    # FortyGuard plan tier: "basic" | "startup" | "premium"
    # Vercel env var: FORTYGUARD_PLAN (optional, defaults to "basic")
    fortyguard_plan: str = "basic"

    # FortyGuard API base URL override (leave blank to use the default)
    # Vercel env var: FORTYGUARD_BASE_URL (optional)
    fortyguard_base_url: str = ""

    # Gemini (Google AI Studio)
    # Vercel env var: GEMINI_API_KEY
    gemini_api_key: str = ""

    # Supabase (Postgres + PostGIS knowledge DB). The publishable/anon key is public;
    # the secret/service key is sensitive — keep it in .env, never commit it.
    # Vercel env vars: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_secret_key: str = ""

    # knowledge provider: "auto" (supabase if configured, else seed), "supabase", "seed"
    knowledge_provider: str = "auto"

    @property
    def use_seed_knowledge(self) -> bool:
        """True when we should use the bundled seed data instead of Supabase."""
        if self.knowledge_provider == "supabase":
            return False
        if self.knowledge_provider == "seed":
            return True
        # auto: use seed when no Supabase URL/key is configured
        return not (self.supabase_url and self.supabase_publishable_key)

    # heat provider: "auto" (real if key present, else mock), "real", "mock"
    heat_provider: str = "auto"

    @property
    def use_mock_heat(self) -> bool:
        if self.heat_provider == "real":
            return False
        if self.heat_provider == "mock":
            return True
        # auto: mock when no key
        return not self.fortyguard_api_key


settings = Settings()
