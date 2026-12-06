"""
Application configuration — all settings loaded from environment / .env file.
Never hardcode secrets here.
"""

from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_REPO_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Reads values from .env (or real env vars in production)."""

    model_config = SettingsConfigDict(
        env_file=(".env", str(_REPO_ROOT / ".env")),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Database (MySQL / PostgreSQL / SQLite)
    database_url: str

    # JWT
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Outbound email via Brevo HTTP API (port 443; works on Render free tier).
    brevo_api_key: str | None = None
    email_from: str | None = None
    otp_hash_secret: str | None = None
    otp_expiration_minutes: int = 10
    otp_resend_cooldown_seconds: int = 60
    otp_max_attempts: int = 5

    # CORS
    cors_origins: str = (
        "https://glucosense-nine.vercel.app,"
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:3000"
    )  # comma-separated if multiple

    # ML model (resolved from repository root so starting from backend/ works)
    model_version: str = "idpd-v1"
    use_stub_model: bool = False
    model_artifact_path: str = str(_REPO_ROOT / "ml" / "saved_models" / "idpd-v1" / "xai_hedl.joblib")

    # Logging
    log_level: str = "INFO"

    # Testing (optional — only needed when running tests)
    test_database_url: str | None = None

    @field_validator("model_artifact_path", mode="after")
    @classmethod
    def _resolve_model_artifact_path(cls, value: str) -> str:
        path = Path(value)
        if not path.is_absolute() and not path.exists():
            repo_candidate = _REPO_ROOT / path
            if repo_candidate.exists():
                return str(repo_candidate)
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        """Split comma-separated CORS_ORIGINS into normalized origin strings."""
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


settings = Settings()  # type: ignore[call-arg]
