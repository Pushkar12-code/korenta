from datetime import date, datetime
from typing import Optional
import re
from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_mobile(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    # Strip leading India country code (+91 / 91) if 12 digits
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


# --- Auth & Users ---
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    college_name: str = Field(..., min_length=2, max_length=200)
    mobile_number: Optional[str] = Field(default=None, max_length=20)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("Please enter a valid email address.")
        return v

    @field_validator("name", "college_name")
    @classmethod
    def strip_text(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Field must contain at least 2 characters.")
        return v

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        digits = normalize_mobile(v)
        if len(digits) != 10:
            raise ValueError("Mobile number must be exactly 10 digits.")
        return digits


class InternshipApplyRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., max_length=255)
    mobile_number: str = Field(..., max_length=20)
    gender: str = Field(..., min_length=1, max_length=30)
    college_name: str = Field(..., min_length=2, max_length=200)
    degree_branch: str = Field(..., min_length=2, max_length=160)
    year_semester: str = Field(..., min_length=1, max_length=80)
    city_state: str = Field(..., min_length=2, max_length=160)
    domain_id: int
    duration_days: int
    linkedin_url: Optional[str] = Field(default=None, max_length=500)
    github_url: Optional[str] = Field(default=None, max_length=500)
    referral_source: str = Field(..., min_length=2, max_length=80)
    referred_by: Optional[str] = Field(default=None, max_length=24)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("Please enter a valid email address.")
        return v

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        digits = normalize_mobile(v)
        if len(digits) != 10:
            raise ValueError("Please enter a valid 10-digit mobile number.")
        return digits

    @field_validator("duration_days")
    @classmethod
    def check_duration(cls, v: int) -> int:
        if v not in (30, 90):
            raise ValueError("Duration must be either 1 Month (30 days) or 3 Months (90 days).")
        return v

    @field_validator("linkedin_url", "github_url")
    @classmethod
    def validate_optional_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        v = v.strip()
        if not v:
            return None
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("Profile URL must start with http:// or https://")
        return v

    @field_validator("name", "college_name", "degree_branch", "year_semester", "city_state", "gender", "referral_source")
    @classmethod
    def strip_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("This field is required.")
        return v


class StudentLogin(BaseModel):
    email: str
    mobile_number: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("mobile_number")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        digits = normalize_mobile(v)
        if len(digits) != 10:
            raise ValueError("Please enter your 10-digit registered mobile number.")
        return digits


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    mobile_number: Optional[str] = None
    gender: Optional[str] = None
    college_name: str
    degree_branch: Optional[str] = None
    year_semester: Optional[str] = None
    city_state: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    referral_source: Optional[str] = None
    username: Optional[str] = None
    referral_code: Optional[str] = None
    referred_by: Optional[str] = None
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class AdminOTPRequiredResponse(BaseModel):
    requires_otp: bool = True
    message: str = "OTP sent to admin email"
    email: str
    expires_in_seconds: int = 300


class AdminOTPVerifyRequest(BaseModel):
    email: str
    otp: str = Field(..., min_length=6, max_length=6)

    @field_validator("email")
    @classmethod
    def normalize_admin_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("otp")
    @classmethod
    def normalize_otp(cls, v: str) -> str:
        digits = (v or "").strip()
        if not digits.isdigit() or len(digits) != 6:
            raise ValueError("OTP must be a 6-digit numeric code.")
        return digits


# --- Domains & Tasks ---
class DomainTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    level: int
    title: str
    description: str
    deliverables: str
    estimated_hours: int


class DomainOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    category: str = "Development"
    short_description: str
    description: str
    icon_name: str
    accent_color: str
    skills: list[str]
    durations: list[int]
    tasks: list[DomainTaskOut]


class PlatformStats(BaseModel):
    enrolled_interns: int
    domains_count: int
    certificates_issued: int
    active_submissions: int


# --- Enrollments & Submissions ---
class EnrollmentCreate(BaseModel):
    domain_id: int
    duration_days: int

    @field_validator("duration_days")
    @classmethod
    def check_duration(cls, v: int) -> int:
        if v not in (30, 90):
            raise ValueError("Duration must be either 1 Month (30 days) or 3 Months (90 days).")
        return v


class SubmissionCreate(BaseModel):
    github_url: str = Field(..., max_length=500)
    demo_url: str = Field(..., max_length=500)
    notes: str = Field(default="", max_length=2000)

    @field_validator("github_url", "demo_url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        v = v.strip()
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("URL must start with http:// or https://")
        return v

    @field_validator("notes")
    @classmethod
    def strip_notes(cls, v: str) -> str:
        return v.strip()


class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    github_url: str
    demo_url: str
    notes: str
    submitted_at: datetime


class TaskSubmissionCreate(BaseModel):
    github_url: str = Field(..., max_length=500)
    demo_url: Optional[str] = Field(default=None, max_length=500)
    linkedin_url: Optional[str] = Field(default=None, max_length=500)
    summary: str = Field(default="", max_length=2000)

    @field_validator("github_url")
    @classmethod
    def validate_github(cls, v: str) -> str:
        v = v.strip()
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("GitHub Repo URL must start with http:// or https://")
        return v

    @field_validator("demo_url", "linkedin_url")
    @classmethod
    def validate_optional_task_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        v = v.strip()
        if not v:
            return None
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("URL must start with http:// or https://")
        return v

    @field_validator("summary")
    @classmethod
    def strip_summary(cls, v: str) -> str:
        return v.strip()


class TaskSubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    task_level: int
    github_url: str
    normalized_repo: Optional[str] = None
    demo_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    summary: str = ""
    status: str  # SUBMITTED | AUTO_APPROVED | APPROVED | CHANGES_REQUESTED
    verification_reason: Optional[str] = None
    repo_metadata: Optional[str] = None
    checked_at: Optional[datetime] = None
    submitted_at: datetime
    updated_at: datetime


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    enrollment_id: str
    duration_days: int
    start_date: date
    end_date: date
    status: str
    certificate_id: Optional[str] = None
    certificate_issued_at: Optional[datetime] = None
    payment_status: str = "FREE"  # FREE | PENDING | PAID
    certificate_price: int = 0
    certificate_unlocked: bool = True
    admin_feedback: Optional[str] = None
    linkedin_shared: bool = False
    linkedin_status: str = "pending"
    linkedin_post_url: Optional[str] = None
    linkedin_screenshot_path: Optional[str] = None
    linkedin_submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    domain: DomainOut
    latest_submission: Optional[SubmissionOut] = None
    submission_count: int = 0
    task_submissions: list[TaskSubmissionOut] = []
    required_tasks_count: int = 5
    verified_tasks_count: int = 0
    submitted_tasks_count: int = 0
    changes_requested_count: int = 0


class ApplyResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    enrollment: EnrollmentOut
    email_status: dict


# --- Admin ---
class AdminMetrics(BaseModel):
    total_students: int
    total_enrollments: int
    enrolled_only: int
    pending_reviews: int
    approved_certificates: int
    rejected_count: int


class AdminEnrollmentOut(BaseModel):
    id: int
    enrollment_id: str
    student_id: int
    student_name: str
    student_email: str
    student_mobile: Optional[str] = None
    college_name: str
    domain_id: int
    domain_title: str
    domain_slug: str
    domain_tasks: list[DomainTaskOut] = []
    duration_days: int
    start_date: date
    end_date: date
    status: str
    certificate_id: Optional[str] = None
    certificate_issued_at: Optional[datetime] = None
    payment_status: str = "FREE"
    certificate_price: int = 0
    certificate_unlocked: bool = True
    admin_feedback: Optional[str] = None
    linkedin_shared: bool = False
    linkedin_status: str = "pending"
    linkedin_post_url: Optional[str] = None
    linkedin_screenshot_path: Optional[str] = None
    linkedin_submitted_at: Optional[datetime] = None
    latest_submission: Optional[SubmissionOut] = None
    task_submissions: list[TaskSubmissionOut] = []
    required_tasks_count: int = 5
    verified_tasks_count: int = 0
    submitted_tasks_count: int = 0
    changes_requested_count: int = 0
    created_at: datetime
    updated_at: datetime


class AdminReviewRequest(BaseModel):
    action: str  # approve | reject
    feedback: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("action")
    @classmethod
    def validate_action(cls, v: str) -> str:
        v = v.strip().lower()
        if v not in ("approve", "reject"):
            raise ValueError("Action must be 'approve' or 'reject'.")
        return v


class AdminTaskReviewRequest(BaseModel):
    action: str  # approve | request_changes
    feedback: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("action")
    @classmethod
    def validate_task_action(cls, v: str) -> str:
        v = v.strip().lower()
        if v not in ("approve", "request_changes"):
            raise ValueError("Action must be 'approve' or 'request_changes'.")
        return v


class AdminApproveAllRequest(BaseModel):
    feedback: Optional[str] = Field(default=None, max_length=1000)


class AdminPaymentStatusUpdate(BaseModel):
    payment_status: str  # FREE | PENDING | PAID

    @field_validator("payment_status")
    @classmethod
    def validate_payment_status(cls, v: str) -> str:
        v = v.strip().upper()
        if v not in ("FREE", "PENDING", "PAID"):
            raise ValueError("payment_status must be 'FREE', 'PENDING', or 'PAID'.")
        return v


# --- Verification ---
class CertificateVerifyOut(BaseModel):
    verified: bool
    type: str = "certificate"  # "certificate" | "offer_letter"
    certificate_id: Optional[str] = None
    enrollment_id: str
    ref_id: Optional[str] = None
    student_name: str
    college_name: str
    college: Optional[str] = None
    domain_title: str
    domain: Optional[str] = None
    duration_days: int
    duration: Optional[str] = None
    start_date: date
    end_date: date
    issue_date: date
    status: str
    issuer: str = "Korenta Technologies"


# --- Contact Messages ---
class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., max_length=255)
    subject: str = Field(..., min_length=2, max_length=120)
    message: str = Field(..., min_length=5, max_length=3000)

    @field_validator("email")
    @classmethod
    def validate_contact_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("Please enter a valid email address.")
        return v

    @field_validator("name", "subject", "message")
    @classmethod
    def strip_contact_text(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("This field cannot be empty.")
        return v


class ContactMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    subject: str
    message: str
    status: str
    created_at: datetime


class ContactMessageStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        v = v.strip().lower()
        if v not in ("new", "reviewed"):
            raise ValueError("Status must be 'new' or 'reviewed'.")
        return v


# --- Referrals ---
class ReferralStatsOut(BaseModel):
    referral_code: str
    referral_link: str
    referral_count: int
    total_referral_count: int = 0
    target_count: int = 20
    milestone_reached: bool
    referred_students: list[dict]


class AdminReferralSummaryOut(BaseModel):
    user_id: int
    name: str
    email: str
    college_name: str
    referral_code: str
    verified_count: int
    total_count: int
    target_count: int = 20
    milestone_reached: bool


# --- Public Portfolio ---
class PortfolioEnrollmentOut(BaseModel):
    enrollment_id: str
    domain_title: str
    domain_slug: str
    category: str
    duration_days: int
    start_date: date
    end_date: date
    status: str
    task_count: int
    certificate_id: Optional[str] = None
    certificate_issued_at: Optional[datetime] = None
    github_url: Optional[str] = None
    demo_url: Optional[str] = None
    submission_notes: Optional[str] = None
    linkedin_add_url: Optional[str] = None


class PortfolioOut(BaseModel):
    name: str
    username: str
    college_name: str
    degree_branch: Optional[str] = None
    year_semester: Optional[str] = None
    city_state: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    has_verified_cert: bool
    enrollments: list[PortfolioEnrollmentOut]


# --- Optional Paid Upgrades ---
class UpgradePlanOut(BaseModel):
    plan_key: str
    plan_name: str
    amount_inr: int
    tagline: str
    perks: list[str]
    requires_address: bool = False


class UpgradeRequestCreate(BaseModel):
    plan_key: str
    enrollment_id: Optional[int] = None
    upi_reference: str = Field(..., min_length=4, max_length=120)
    shipping_address: Optional[str] = Field(default=None, max_length=600)
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("upi_reference")
    @classmethod
    def strip_upi(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 4:
            raise ValueError("Please enter a valid UPI transaction / reference ID.")
        return v


class UpgradeRequestOut(BaseModel):
    id: int
    user_id: int
    student_name: str
    student_email: str
    enrollment_ref: Optional[str] = None
    plan_key: str
    plan_name: str
    amount_inr: int
    upi_reference: str
    shipping_address: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime


class UpgradeStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_upgrade_status(cls, v: str) -> str:
        v = v.strip().lower()
        if v not in ("pending", "paid", "fulfilled", "rejected"):
            raise ValueError("Status must be pending, paid, fulfilled, or rejected.")
        return v
