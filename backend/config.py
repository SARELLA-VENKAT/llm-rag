"""
Configuration — single source of truth for all settings.
Reads from environment variables via .env file and adapts safely for production/serverless.
"""

import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Environment
    environment: str = "development"

    # Database
    database_url: str = "sqlite+aiosqlite:///./feasibility.db"

    # Security (supports NEXTAUTH_SECRET fallback via env if JWT_SECRET omitted)
    jwt_secret: str = os.getenv("NEXTAUTH_SECRET", "CHANGE-ME-IN-PRODUCTION")
    jwt_algorithm: str = "HS256"
    encryption_key: str = "CHANGE-ME-IN-PRODUCTION"  # Fernet / AES-256 API key encryption

    # CORS
    allowed_origins: str = "http://localhost:3000"

    # ChromaDB (uses /tmp on read-only serverless hosts like Vercel)
    chromadb_path: str = "/tmp/chromadb_data" if os.getenv("VERCEL") else "./chromadb_data"

    # Rate Limiting
    rate_limit_analyze: str = "5/hour"
    rate_limit_read: str = "60/minute"
    rate_limit_write: str = "30/minute"

    # LLM & Search Providers
    openrouter_api_key: str = ""
    serper_api_key: str = ""
    tavily_api_key: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
