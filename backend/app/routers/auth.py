from datetime import date, timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.email_service import send_confirmation_email
from app.models import Domain, Enrollment, User
from app.routers.enrollments import _generate_enrollment_id, serialize_enrollment
from app.utils import generate_unique_referral_code, generate_unique_username
from app.schemas import (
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

    # Auto-approve enrollment immediately so student can start without admin wait
    start_date = date.today()
    end_date = start_date + timedelta(days=payload.duration_days)
    enrollment = Enrollment(
        enrollment_id=_generate_enrollment_id(db),
        user_id=user.id,
        domain_id=domain.id,
        duration_days=payload.duration_days,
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


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Secured Email + Password login (required for Founder/CHRO Admin accounts)."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
