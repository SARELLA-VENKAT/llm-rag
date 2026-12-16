"""
Database connection and session management.
One async engine, one session factory, one get_db dependency.
Supports both local SQLite (dev) and PostgreSQL + asyncpg (Supabase Direct/Pooler, Neon, Render).
"""

from urllib.parse import parse_qs, urlencode, urlparse, urlunparse
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from config import get_settings

settings = get_settings()


def _prepare_async_db(raw_url: str):
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://") and "+asyncpg" not in url:
        url = "postgresql+asyncpg://" + url[len("postgresql://"):]

    if url.startswith("sqlite"):
        return url, {"echo": False, "connect_args": {"check_same_thread": False}}

    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    connect_args = {}
    sslmode = qs.pop("sslmode", [None])[0]
    qs.pop("channel_binding", None)
    host = (parsed.hostname or "").lower()

    if (sslmode and sslmode.lower() in {"require", "verify-ca", "verify-full"}) or host.endswith(
        (".supabase.co", ".supabase.com", ".neon.tech")
    ):
        connect_args["ssl"] = "require"

    # Supabase PgBouncer Transaction/Session pooler requires disabling asyncpg statement cache
    if "pooler.supabase.com" in host or parsed.port == 6543:
        connect_args["statement_cache_size"] = 0

    clean_query = urlencode({k: v[0] for k, v in qs.items()}, doseq=False)
    clean_url = urlunparse(parsed._replace(query=clean_query))
    return clean_url, {
        "echo": False,
        "pool_size": 5,
        "max_overflow": 10,
        "pool_pre_ping": True,
        "connect_args": connect_args,
    }


db_url, engine_kwargs = _prepare_async_db(settings.database_url)
engine = create_async_engine(db_url, **engine_kwargs)

async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db():
    """FastAPI dependency — yields an async DB session, auto-closes."""
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Create all tables. Called once on startup."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
