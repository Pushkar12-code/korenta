from datetime import date, datetime, timedelta, timezone
import hashlib
import hmac
import secrets
from typing import Union
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.config import get_settings
from app.database import get_db
from app.email_service import send_admin_otp_email, send_confirmation_email
from app.models import AdminOTP, Domain, Enrollment, User
from app.routers.enrollments import _generate_enrollment_id, serialize_enrollment
from app.utils import generate_unique_referral_code, generate_unique_username
from app.schemas import (
    AdminOTPRequiredResponse,
    AdminOTPVerifyRequest,
    ApplyResponse,
    AuthResponse,
    InternshipApplyRequest,
    StudentLogin,
    UserLogin,
    UserOut,
    UserRegister,
    normalize_mobile,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

ADMIN_OTP_TTL_MINUTES = 5
ADMIN_OTP_MAX_ATTEMPTS = 5
ADMIN_OTP_RESEND_COOLDOWN_SECONDS = 15


def _hash_admin_otp(email: str, otp_code: str) -> str:
    secret = get_settings().SECRET_KEY.encode("utf-8")
    msg = f"{email.strip().lower()}:{otp_code.strip()}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _issue_admin_otp(user: User, db: Session) -> AdminOTPRequiredResponse:
    now = datetime.now(timezone.utc)
    latest_otp = (
        db.query(AdminOTP)
        .filter(AdminOTP.user_id == user.id, AdminOTP.used.is_(False))
        .order_by(AdminOTP.created_at.desc())
        .first()
    )
    if latest_otp:
        elapsed = (now - _as_utc(latest_otp.created_at)).total_seconds()
        if elapsed < ADMIN_OTP_RESEND_COOLDOWN_SECONDS:
            wait = max(1, int(ADMIN_OTP_RESEND_COOLDOWN_SECONDS - elapsed))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"An OTP was just sent. Please wait {wait}s before requesting another code.",
            )

    # Invalidate any earlier unused OTPs for this admin
    (
        db.query(AdminOTP)
        .filter(AdminOTP.user_id == user.id, AdminOTP.used.is_(False))
        .update({"used": True}, synchronize_session=False)
    )

    otp_code = f"{secrets.randbelow(1_000_000):06d}"
    otp_record = AdminOTP(
        user_id=user.id,
        email=user.email,
        otp_code_hash=_hash_admin_otp(user.email, otp_code),
        attempts=0,
        max_attempts=ADMIN_OTP_MAX_ATTEMPTS,
        expires_at=now + timedelta(minutes=ADMIN_OTP_TTL_MINUTES),
        used=False,
    )
    db.add(otp_record)
    db.commit()

    send_admin_otp_email(
        to_email=user.email,
        to_name=user.name,
        otp_code=otp_code,
        expires_minutes=ADMIN_OTP_TTL_MINUTES,
    )

    return AdminOTPRequiredResponse(
        requires_otp=True,
        message="OTP sent to admin email",
        email=user.email,
        expires_in_seconds=ADMIN_OTP_TTL_MINUTES * 60,
    )


@router.post("/apply", response_model=ApplyResponse, status_code=status.HTTP_201_CREATED)
def apply_and_register(payload: InternshipApplyRequest, db: Session = Depends(get_db)):
    """Full single-step internship registration: auto-creates account, auto-approves enrollment, and sends confirmation email."""
    domain = (
        db.query(Domain)
        .options(joinedload(Domain.tasks))
        .filter(Domain.id == payload.domain_id)
        .first()
    )
    if not domain:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected internship domain was not found.",
        )

    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        if existing.role == "admin":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This email belongs to an administrator account.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in with your Email + Mobile Number.",
        )

    # Resolve valid referrer code if supplied via ?ref=...
    referred_by_code = None
    if payload.referred_by and payload.referred_by.strip():
        candidate = payload.referred_by.strip().upper()
        referrer = db.query(User.id).filter(User.referral_code == candidate).first()
        if referrer:
            referred_by_code = candidate

    # Create student account (passwordless student access via Email + Mobile)
    internal_secret = secrets.token_urlsafe(24)
    user = User(
        name=payload.name,
        email=payload.email,
        mobile_number=payload.mobile_number,
        gender=payload.gender,
        password_hash=hash_password(internal_secret),
        college_name=payload.college_name,
        degree_branch=payload.degree_branch,
        year_semester=payload.year_semester,
        city_state=payload.city_state,
        linkedin_url=payload.linkedin_url,
        github_url=payload.github_url,
        referral_source=payload.referral_source,
        username=generate_unique_username(db, payload.name),
        referral_code=generate_unique_referral_code(db, payload.name),
        referred_by=referred_by_code,
        role="student",
    )
    db.add(user)
    db.flush()

    # Auto-approve enrollment immediately on the standardized 1-Month (30-day) track
    duration_days = 30
    start_date = date.today()
    end_date = start_date + timedelta(days=duration_days)
    enrollment = Enrollment(
        enrollment_id=_generate_enrollment_id(db),
        user_id=user.id,
        domain_id=domain.id,
        duration_days=duration_days,
        start_date=start_date,
        end_date=end_date,
        status="enrolled",
        linkedin_shared=False,
        linkedin_status="pending",
    )
    db.add(enrollment)
    db.commit()
    db.refresh(user)
    db.refresh(enrollment)

    full_enrollment = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
        )
        .filter(Enrollment.id == enrollment.id)
        .first()
    )

    email_status = send_confirmation_email(
        to_email=user.email,
        student_name=user.name,
        mobile_number=user.mobile_number or payload.mobile_number,
        domain_title=domain.title,
        duration_days=enrollment.duration_days,
        enrollment_id=enrollment.enrollment_id,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
    )

    token = create_access_token(user_id=user.id, role=user.role)
    return ApplyResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        enrollment=serialize_enrollment(full_enrollment),
        email_status=email_status,
    )


@router.post("/student-login", response_model=AuthResponse)
def student_login(payload: StudentLogin, db: Session = Depends(get_db)):
    """Passwordless student login using registered Email Address + 10-digit Mobile Number."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No student account found with this email and mobile number.",
        )
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts must sign in using the Admin Login tab (Email + Password).",
        )
    stored_mobile = normalize_mobile(user.mobile_number or "")
    if not stored_mobile or stored_mobile != payload.mobile_number:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or mobile number. Please check and try again.",
        )

    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in.",
        )

    user = User(
        name=payload.name,
        email=payload.email,
        mobile_number=payload.mobile_number,
        password_hash=hash_password(payload.password),
        college_name=payload.college_name,
        username=generate_unique_username(db, payload.name),
        referral_code=generate_unique_referral_code(db, payload.name),
        role="student",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=Union[AdminOTPRequiredResponse, AuthResponse])
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Secured Email + Password login. Admins must complete Email 2FA OTP verification."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if user.role == "admin":
        return _issue_admin_otp(user, db)

    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/admin/login", response_model=AdminOTPRequiredResponse)
def admin_login_step1(payload: UserLogin, db: Session = Depends(get_db)):
    """Step 1 of Admin 2FA login: verify password and email a 6-digit OTP."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator email or password.",
        )
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Administrator credentials are required.",
        )
    return _issue_admin_otp(user, db)


@router.post("/admin/verify-otp", response_model=AuthResponse)
def admin_verify_otp(payload: AdminOTPVerifyRequest, db: Session = Depends(get_db)):
    """Step 2 of Admin 2FA login: validate 6-digit OTP with expiry & attempt limits."""
    user = db.query(User).filter(User.email == payload.email, User.role == "admin").first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid verification request.",
        )

    otp_record = (
        db.query(AdminOTP)
        .filter(AdminOTP.user_id == user.id, AdminOTP.used.is_(False))
        .order_by(AdminOTP.created_at.desc())
        .first()
    )
    if not otp_record or not otp_record.otp_code_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active OTP found. Please sign in again to request a new code.",
        )

    now = datetime.now(timezone.utc)
    if _as_utc(otp_record.expires_at) <= now:
        otp_record.used = True
        otp_record.otp_code_hash = ""
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new 6-digit code.",
        )

    if otp_record.attempts >= otp_record.max_attempts:
        otp_record.used = True
        otp_record.otp_code_hash = ""
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum OTP attempts exceeded. Please sign in again to request a new code.",
        )

    expected_hash = otp_record.otp_code_hash
    supplied_hash = _hash_admin_otp(user.email, payload.otp)
    if not hmac.compare_digest(expected_hash, supplied_hash):
        otp_record.attempts += 1
        if otp_record.attempts >= otp_record.max_attempts:
            otp_record.used = True
            otp_record.otp_code_hash = ""
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many wrong attempts. This OTP is locked — please request a new code.",
            )
        remaining = otp_record.max_attempts - otp_record.attempts
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid OTP code. {remaining} attempt{'s' if remaining != 1 else ''} remaining.",
        )

    # Valid OTP — clear hash immediately and issue real Admin JWT
    otp_record.used = True
    otp_record.otp_code_hash = ""
    db.commit()

    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
