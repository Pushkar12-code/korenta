import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = BACKEND_DIR / "assets"


class Settings:
    APP_NAME: str = "Korenta Technologies API"
    BRAND_NAME: str = "Korenta"
    LEGAL_NAME: str = "Korenta Technologies"
    TAGLINE: str = "Build Real Skills. Prove Your Work."
    SUPPORT_EMAIL: str = os.getenv("SUPPORT_EMAIL", "support@korenta.online")
    WEBSITE_DOMAIN: str = os.getenv("WEBSITE_DOMAIN", "korenta.online")
    MSME_LABEL: str = os.getenv("MSME_LABEL", "MSME (Udyam) Reg. No: UDYAM-BR-03-0054937")
    MSME_UDYAM_NUMBER: str = os.getenv("MSME_UDYAM_NUMBER", "UDYAM-BR-03-0054937")
    FOUNDER_NAME: str = os.getenv("FOUNDER_NAME", "Pushkar Kumar")
    FOUNDER_TITLE: str = os.getenv("FOUNDER_TITLE", "Founder, Korenta Technologies")
    FOUNDER_AUTH_TITLE: str = os.getenv(
        "FOUNDER_AUTH_TITLE",
        "Founder & Authorized Signatory, Korenta Technologies",
    )
    CEO_NAME: str = os.getenv("CEO_NAME", "Meraj Fathima")
    CEO_TITLE: str = os.getenv("CEO_TITLE", "CHRO, Korenta Technologies")
    CHRO_NAME: str = os.getenv("CHRO_NAME", os.getenv("CEO_NAME", "Meraj Fathima"))
    CHRO_TITLE: str = os.getenv("CHRO_TITLE", "CHRO, Korenta Technologies")
    PUBLIC_VERIFY_BASE_URL: str = os.getenv(
        "PUBLIC_VERIFY_BASE_URL",
        "https://www.korenta.online/verify",
    ).rstrip("/")
    APP_VERSION: str = "3.0.0"

    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./trackup.db")

    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "korenta-dev-secret-key-change-in-production-9f8a7b6c5d4e3f2a1b0c",
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]

    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

    ADMIN_NAME: str = os.getenv("ADMIN_NAME", "Pushkar Kumar")
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "").strip().lower()
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")
    ADMIN_COLLEGE: str = os.getenv("ADMIN_COLLEGE", "Korenta Technologies HQ")

    FOUNDER_SIGNATURE_PATH: str = os.getenv(
        "FOUNDER_SIGNATURE_PATH",
        str(ASSETS_DIR / "founder_signature.png"),
    )
    CEO_SIGNATURE_PATH: str = os.getenv(
        "CEO_SIGNATURE_PATH",
        str(ASSETS_DIR / "ceo_signature.png"),
    )
    MSME_LOGO_PATH: str = os.getenv(
        "MSME_LOGO_PATH",
        str(ASSETS_DIR / "msme-logo.png"),
    )

    # Brevo Transactional Email API (primary)
    BREVO_API_KEY: str = os.getenv("BREVO_API_KEY", "").strip()
    BREVO_API_URL: str = "https://api.brevo.com/v3/smtp/email"
    BREVO_SENDER_EMAIL: str = os.getenv("BREVO_SENDER_EMAIL", "support@korenta.online").strip()
    BREVO_SENDER_NAME: str = os.getenv("BREVO_SENDER_NAME", "Korenta Technologies").strip()

    # SMTP / Gmail App Password settings (optional fallback if Brevo key is unset)
    SMTP_HOST: str = os.getenv("SMTP_HOST", "").strip()
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "").strip()
    SMTP_PASS: str = os.getenv("SMTP_PASS", "").strip()
    SMTP_FROM_NAME: str = os.getenv("SMTP_FROM_NAME", "Korenta Technologies").strip()
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "").strip()

    # Growth / Community / Optional UPI Upgrades
    WHATSAPP_CHANNEL_URL: str = os.getenv(
        "WHATSAPP_CHANNEL_URL",
        "https://whatsapp.com/channel/0029VbDz6lk4inosisv9RQ1P",
    ).strip()
    UPI_ID: str = os.getenv("UPI_ID", "korenta@upi").strip()

    # Track-specific Certificate Pricing Toggle (INR).
    # 0 = immediate free download; >0 = locked until payment_status == PAID.
    # Offer Letter PDF is ALWAYS free regardless of these settings.
    try:
        CERTIFICATE_PRICE_1M: int = max(0, int(os.environ.get("CERTIFICATE_PRICE_1M", "0").strip() or "0"))
    except ValueError:
        CERTIFICATE_PRICE_1M: int = 0

    try:
        CERTIFICATE_PRICE_3M: int = max(0, int(os.environ.get("CERTIFICATE_PRICE_3M", "0").strip() or "0"))
    except ValueError:
        CERTIFICATE_PRICE_3M: int = 0

    # Optional GitHub token to raise GitHub API rate limits during automated checks
    GITHUB_TOKEN: str = os.environ.get("GITHUB_TOKEN", "").strip()

    SEED_DEMO_DATA: bool = os.getenv("SEED_DEMO_DATA", "false").lower() in (
        "1",
        "true",
        "yes",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
