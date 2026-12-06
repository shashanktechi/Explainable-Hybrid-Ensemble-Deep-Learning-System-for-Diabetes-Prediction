"""
Application configuration — all settings loaded from environment / .env file.
Never hardcode secrets here.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Reads values from .env (or real env vars in production)."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database (Supabase PostgreSQL)
    database_url: str

    # JWT
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Outbound email for account verification and password recovery.
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_from_email: str | None = None
    otp_hash_secret: str | None = None
    otp_expiration_minutes: int = 10
    otp_resend_cooldown_seconds: int = 60
    otp_max_attempts: int = 5

    # CORS
    cors_origins: str = "http://localhost:3000"  # comma-separated if multiple

    # ML model (serves real ensemble artifact by default; set USE_STUB_MODEL=true for stub mode)
    model_version: str = "idpd-v1"
    use_stub_model: bool = False
    model_artifact_path: str = "ml/saved_models/idpd-v1/xai_hedl.joblib"

    # Logging
    log_level: str = "INFO"

    # Testing (optional — only needed when running tests)
    test_database_url: str | None = None

    @property
    def cors_origin_list(self) -> list[str]:
        """Split comma-separated CORS_ORIGINS into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",")]


settings = Settings()  # type: ignore[call-arg]
