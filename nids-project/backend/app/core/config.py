"""
NIDS Backend - Core Configuration
"""
import os
import secrets
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App
    APP_NAME: str = "NIDS - Network Intrusion Detection System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Security
    SECRET_KEY: str = secrets.token_urlsafe(32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    # Database
    DATABASE_URL: str = "sqlite:///./nids.db"

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Paths
    BASE_DIR: str = str(Path(__file__).resolve().parent.parent.parent)
    MODELS_DIR: str = ""
    DATA_DIR: str = ""
    UPLOAD_DIR: str = ""

    # Admin defaults (only for initial setup)
    ADMIN_USERNAME: str = "admin"
    ADMIN_EMAIL: str = "admin@nids.local"
    ADMIN_PASSWORD: str = ""

    class Config:
        env_file = ".env"
        extra = "allow"

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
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
