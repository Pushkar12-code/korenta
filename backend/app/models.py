from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    mobile_number = Column(String(20), nullable=True, index=True)
    gender = Column(String(30), nullable=True)
    password_hash = Column(String(255), nullable=False)
    college_name = Column(String(200), nullable=False)
    degree_branch = Column(String(160), nullable=True)
    year_semester = Column(String(80), nullable=True)
    city_state = Column(String(160), nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    referral_source = Column(String(80), nullable=True)
    username = Column(String(80), unique=True, index=True, nullable=True)
    referral_code = Column(String(24), unique=True, index=True, nullable=True)
    referred_by = Column(String(24), index=True, nullable=True)
    role = Column(String(20), default="student", nullable=False)  # student | admin
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    enrollments = relationship(
        "Enrollment", back_populates="user", cascade="all, delete-orphan"
    )


class AdminOTP(Base):
    __tablename__ = "admin_otps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    otp_code_hash = Column(String(255), nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    max_attempts = Column(Integer, default=5, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User")


class Domain(Base):
    __tablename__ = "domains"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    title = Column(String(120), nullable=False)
    category = Column(String(60), default="Development", nullable=False, index=True)
    short_description = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    icon_name = Column(String(50), default="code", nullable=False)
    accent_color = Column(String(20), default="#2563EB", nullable=False)
    skills = Column(Text, default="", nullable=False)  # comma-separated tags
    durations = Column(String(50), default="30", nullable=False)
    display_order = Column(Integer, default=0, nullable=False)

    tasks = relationship(
        "DomainTask",
        back_populates="domain",
        order_by="DomainTask.level",
        cascade="all, delete-orphan",
    )
    enrollments = relationship("Enrollment", back_populates="domain")


class DomainTask(Base):
    __tablename__ = "domain_tasks"
    __table_args__ = (
        UniqueConstraint("domain_id", "level", name="uq_domain_task_level"),
    )

    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False, index=True)
    level = Column(Integer, nullable=False)  # 1, 2, 3
    title = Column(String(160), nullable=False)
    description = Column(Text, nullable=False)
    deliverables = Column(Text, nullable=False)
    estimated_hours = Column(Integer, default=8, nullable=False)

    domain = relationship("Domain", back_populates="tasks")


class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    enrollment_id = Column(String(40), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False, index=True)

    duration_days = Column(Integer, nullable=False, default=30)  # Standardized 1-Month (30 days) track
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    # enrolled | submitted | approved | rejected
    status = Column(String(20), default="enrolled", nullable=False, index=True)
    certificate_id = Column(String(40), unique=True, index=True, nullable=True)
    certificate_issued_at = Column(DateTime(timezone=True), nullable=True)
    # FREE | PENDING | PAID (Offer Letter is always free)
    payment_status = Column(String(20), default="FREE", nullable=False, index=True)
    admin_feedback = Column(Text, nullable=True)

    # Mandatory LinkedIn Share Gate
    linkedin_shared = Column(Boolean, default=False, nullable=False)
    linkedin_status = Column(String(30), default="pending", nullable=False)  # pending | submitted | verified
    linkedin_post_url = Column(String(500), nullable=True)
    linkedin_screenshot_path = Column(String(500), nullable=True)
    linkedin_submitted_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User", back_populates="enrollments")
    domain = relationship("Domain", back_populates="enrollments")
    submissions = relationship(
        "Submission",
        back_populates="enrollment",
        order_by="Submission.submitted_at.desc()",
        cascade="all, delete-orphan",
    )
    task_submissions = relationship(
        "TaskSubmission",
        back_populates="enrollment",
        order_by="TaskSubmission.task_level",
        cascade="all, delete-orphan",
    )


class TaskSubmission(Base):
    __tablename__ = "task_submissions"
    __table_args__ = (
        UniqueConstraint("enrollment_id", "task_level", name="uq_enrollment_task_level"),
    )

    id = Column(Integer, primary_key=True, index=True)
    enrollment_id = Column(
        Integer, ForeignKey("enrollments.id"), nullable=False, index=True
    )
    task_level = Column(Integer, nullable=False)  # 1..5
    github_url = Column(String(500), nullable=False)
    normalized_repo = Column(String(300), nullable=True, index=True)
    demo_url = Column(String(500), nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    summary = Column(Text, default="", nullable=False)
    # SUBMITTED | AUTO_APPROVED | APPROVED | CHANGES_REQUESTED
    status = Column(String(30), default="SUBMITTED", nullable=False, index=True)
    verification_reason = Column(Text, nullable=True)
    repo_metadata = Column(Text, nullable=True)
    checked_at = Column(DateTime(timezone=True), nullable=True)
    submitted_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    enrollment = relationship("Enrollment", back_populates="task_submissions")


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(Integer, primary_key=True, index=True)
    enrollment_id = Column(
        Integer, ForeignKey("enrollments.id"), nullable=False, index=True
    )
    github_url = Column(String(500), nullable=False)
    demo_url = Column(String(500), nullable=False)
    notes = Column(Text, default="", nullable=False)
    submitted_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    enrollment = relationship("Enrollment", back_populates="submissions")


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    subject = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(20), default="new", nullable=False, index=True)  # new | reviewed
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class UpgradeRequest(Base):
    __tablename__ = "upgrade_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    enrollment_id = Column(Integer, ForeignKey("enrollments.id"), nullable=True, index=True)
    plan_key = Column(String(50), nullable=False)  # fast_track_review | pro_career_bundle | printed_goodies_pack
    plan_name = Column(String(120), nullable=False)
    amount_inr = Column(Integer, nullable=False)
    upi_reference = Column(String(120), nullable=False)
    shipping_address = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(20), default="pending", nullable=False, index=True)  # pending | paid | fulfilled | rejected
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User")
    enrollment = relationship("Enrollment")
