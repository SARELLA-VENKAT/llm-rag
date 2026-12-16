"""
FastAPI Main Application Entry Point.
Configures CORS, SlowAPI Rate Limiting, Route Registration, and Database Startup.
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from contextlib import asynccontextmanager

from config import get_settings
from database import init_db
from routes import health, users, reports, analyze

settings = get_settings()

# Initialize Rate Limiter
limiter = Limiter(key_func=get_remote_address, default_limits=[settings.rate_limit_read])


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application Lifespan Event — Auto-creates database tables on startup."""
    print("🚀 Initializing database tables...")
    try:
        await init_db()
        print("✅ Database initialized successfully.")
    except Exception as e:
        print(f"⚠️ Database initialization warning (PostgreSQL connection required): {e}")
    yield
    print("🛑 Shutting down backend service.")


app = FastAPI(
    title="LLM-RAG Startup Feasibility Engine API",
    description="Fortress-grade API backend for automated RAG + multi-LLM startup feasibility assessment.",
    version="1.0.0",
    lifespan=lifespan
)

# Attach rate limiter state
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security: CORS Policy Configuration
origins = [origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(health.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(analyze.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "status": "online",
        "app": "LLM-RAG Startup Feasibility Engine API",
        "version": "1.0.0",
        "docs": "/docs"
    }
