from contextlib import asynccontextmanager
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.config import BACKEND_DIR, get_settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    admin,
    auth,
    contact,
    domains,
    enrollments,
    portfolio,
    referrals,
    upgrades,
    verify,
)
from app.seed import seed_database

settings = get_settings()

UPLOADS_DIR = BACKEND_DIR / "uploads"
LINKEDIN_PROOFS_DIR = UPLOADS_DIR / "linkedin_proofs"
LINKEDIN_PROOFS_DIR.mkdir(parents=True, exist_ok=True)


def _ensure_schema_migrations() -> None:
    """Safely add new columns to existing SQLite/PostgreSQL tables without losing data."""
    inspector = inspect(engine)
    table_names = set(inspector.get_table_names())

    if "users" in table_names:
        user_cols = {col["name"] for col in inspector.get_columns("users")}
        user_additions = [
            ("mobile_number", "VARCHAR(20)"),
            ("gender", "VARCHAR(30)"),
            ("degree_branch", "VARCHAR(160)"),
            ("year_semester", "VARCHAR(80)"),
            ("city_state", "VARCHAR(160)"),
            ("linkedin_url", "VARCHAR(500)"),
            ("github_url", "VARCHAR(500)"),
            ("referral_source", "VARCHAR(80)"),
            ("username", "VARCHAR(80)"),
            ("referral_code", "VARCHAR(24)"),
            ("referred_by", "VARCHAR(24)"),
        ]
        with engine.begin() as conn:
            for col_name, col_def in user_additions:
                if col_name not in user_cols:
                    conn.execute(
                        text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")
                    )

    if "domains" in table_names:
        dom_cols = {col["name"] for col in inspector.get_columns("domains")}
        if "category" not in dom_cols:
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "ALTER TABLE domains ADD COLUMN category VARCHAR(60) NOT NULL DEFAULT 'Development'"
                    )
                )

    if "enrollments" in table_names:
        enr_cols = {col["name"] for col in inspector.get_columns("enrollments")}
        additions = [
            ("linkedin_shared", "BOOLEAN NOT NULL DEFAULT FALSE"),
            ("linkedin_status", "VARCHAR(30) NOT NULL DEFAULT 'pending'"),
            ("linkedin_post_url", "VARCHAR(500)"),
            ("linkedin_screenshot_path", "VARCHAR(500)"),
            ("linkedin_submitted_at", "TIMESTAMP"),
            ("payment_status", "VARCHAR(20) NOT NULL DEFAULT 'FREE'"),
        ]
        with engine.begin() as conn:
            for col_name, col_def in additions:
                if col_name not in enr_cols:
                    conn.execute(
                        text(f"ALTER TABLE enrollments ADD COLUMN {col_name} {col_def}")
                    )


@asynccontextmanager
async def lifespan(_: FastAPI):
    LINKEDIN_PROOFS_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    _ensure_schema_migrations()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Korenta Technologies Virtual Internship Platform — Offer Letters, LinkedIn Gate, 5 Milestone Tasks, Admin Review & Certificate Verification.",
    lifespan=lifespan,
)

cors_origins: list[str] = [
    "https://www.korenta.online",
    "https://korenta.online",
    "https://korenta.vercel.app",
    "https://codemint-frontend-eight.vercel.app",
    "http://localhost:5173",
]
frontend_env = os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
if frontend_env and frontend_env not in cors_origins:
    cors_origins.append(frontend_env)
for origin in settings.CORS_ORIGINS:
    clean_origin = origin.strip().rstrip("/")
    if clean_origin and clean_origin not in cors_origins:
        cors_origins.append(clean_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded LinkedIn proof screenshots cleanly (works locally and on Render)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(domains.router)
app.include_router(enrollments.router)
app.include_router(admin.router)
app.include_router(verify.router)
app.include_router(contact.router)
app.include_router(portfolio.router)
app.include_router(referrals.router)
app.include_router(upgrades.router)


@app.get("/api/public-config", tags=["Health"])
def public_config():
    return {
        "whatsapp_channel_url": settings.WHATSAPP_CHANNEL_URL,
        "upi_id": settings.UPI_ID,
        "frontend_url": settings.FRONTEND_URL,
        "support_email": settings.SUPPORT_EMAIL,
        "certificate_price_1m": settings.CERTIFICATE_PRICE_1M,
        "certificate_price_3m": settings.CERTIFICATE_PRICE_3M,
    }


@app.get("/", tags=["Health"])
def root():
    return {
        "name": settings.APP_NAME,
        "brand": settings.BRAND_NAME,
        "tagline": settings.TAGLINE,
        "support": settings.SUPPORT_EMAIL,
        "status": "ok",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "healthy", "version": settings.APP_VERSION}
