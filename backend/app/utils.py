"""Shared helpers for usernames, referral codes, and LinkedIn deep links."""
from datetime import date
import random
import re
from urllib.parse import quote
from sqlalchemy.orm import Session

from app.models import User


def _slugify_name(name: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9\s-]", "", (name or "intern").lower()).strip()
    clean = re.sub(r"[\s_-]+", "-", clean).strip("-")
    return clean[:40] or "intern"


def generate_unique_username(db: Session, name: str) -> str:
    base = _slugify_name(name)
    for _ in range(25):
        suffix = random.randint(100, 999)
        candidate = f"{base}-{suffix}"
        if not db.query(User.id).filter(User.username == candidate).first():
            return candidate
    # Guaranteed fallback using 5-digit suffix
    return f"{base}-{random.randint(10000, 99999)}"


def generate_unique_referral_code(db: Session, name: str) -> str:
    parts = [p for p in re.sub(r"[^a-zA-Z\s]", "", (name or "CM")).upper().split() if p]
    if len(parts) >= 2:
        initials = f"{parts[0][0]}{parts[-1][0]}"
    elif parts:
        initials = (parts[0][:2]).ljust(2, "X")
    else:
        initials = "CM"

    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(40):
        digits = "".join(random.choices("23456789", k=2))
        code = f"CM-{initials}{digits}"
        if not db.query(User.id).filter(User.referral_code == code).first():
            return code
    suffix = "".join(random.choices(alphabet, k=4))
    return f"CM-{initials}{suffix}"


def build_linkedin_add_cert_url(
    *,
    domain_title: str,
    cert_id: str,
    issue_date: date,
    frontend_url: str,
) -> str:
    base_url = frontend_url.rstrip("/")
    cert_url = f"{base_url}/verify?id={cert_id}"
    return (
        "https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME"
        f"&name={quote(f'{domain_title} Virtual Internship')}"
        f"&organizationName={quote('CodeMint Technologies')}"
        f"&issueYear={issue_date.year}"
        f"&issueMonth={issue_date.month}"
        f"&certId={quote(cert_id)}"
        f"&certUrl={quote(cert_url, safe='')}"
    )
