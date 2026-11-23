"""
NIDS Backend - Core Configuration
"""
import os
import secrets
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # App
    APP_NAME: str = "NIDS - Network Intrusion Detection System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Security - Persistent secret key so restarts do not invalidate tokens
    SECRET_KEY: str = "nids-soc-sentinel-jwt-secret-key-2026-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    # Paths - Deterministic absolute paths based on BASE_DIR
    BASE_DIR: str = str(Path(__file__).resolve().parent.parent.parent)
    DATABASE_URL: str = ""
    MODELS_DIR: str = ""
    DATA_DIR: str = ""
    UPLOAD_DIR: str = ""

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Admin defaults (only for initial setup)
    ADMIN_USERNAME: str = "admin"
    ADMIN_EMAIL: str = "admin@nids.local"
    ADMIN_PASSWORD: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="allow")

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if not self.DATABASE_URL or self.DATABASE_URL == "sqlite:///./nids.db":
            db_path = os.path.join(self.BASE_DIR, "nids.db").replace("\\", "/")
            self.DATABASE_URL = f"sqlite:///{db_path}"
        if not self.MODELS_DIR:
            self.MODELS_DIR = os.path.join(self.BASE_DIR, "models")
        if not self.DATA_DIR:
            self.DATA_DIR = os.path.join(self.BASE_DIR, "data")
        if not self.UPLOAD_DIR:
            self.UPLOAD_DIR = os.path.join(self.BASE_DIR, "data", "uploads")
        # Ensure directories exist
        os.makedirs(self.MODELS_DIR, exist_ok=True)
        os.makedirs(self.DATA_DIR, exist_ok=True)
        os.makedirs(self.UPLOAD_DIR, exist_ok=True)
        os.makedirs(os.path.join(self.DATA_DIR, "sample"), exist_ok=True)
        os.makedirs(os.path.join(self.DATA_DIR, "datasets"), exist_ok=True)


settings = Settings()
