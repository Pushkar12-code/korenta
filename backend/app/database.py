from urllib.parse import parse_qs, urlparse

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import get_settings

settings = get_settings()


def _normalize_database_url(raw_url: str) -> str:
    """Normalize postgres:// and plain postgresql:// URLs to SQLAlchemy's psycopg v3 driver."""
    url = (raw_url or "").strip()
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _build_engine_kwargs(url: str) -> dict:
    kwargs: dict = {"pool_pre_ping": True}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    elif url.startswith("postgresql"):
        # Recycle pooled connections cleanly for serverless Neon PostgreSQL
        kwargs["pool_recycle"] = 300
        parsed = urlparse(url)
        query_params = {k.lower(): v for k, v in parse_qs(parsed.query).items()}
        if "sslmode" not in query_params:
            kwargs["connect_args"] = {"sslmode": "require"}
    return kwargs


DATABASE_URL = _normalize_database_url(settings.DATABASE_URL)
engine = create_engine(DATABASE_URL, **_build_engine_kwargs(DATABASE_URL))
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
