from datetime import date, datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.auth import require_admin
from app.database import get_db
from app.email_service import send_completion_certificate_email
from app.models import Domain, Enrollment, TaskSubmission, User
from app.routers.enrollments import compute_payment_state, required_tasks_for_duration
from app.routers.referrals import TARGET_REFERRALS, is_referred_user_verified
from app.schemas import (
    AdminApproveAllRequest,
    AdminEnrollmentOut,
    AdminMetrics,
    AdminPaymentStatusUpdate,
    AdminReferralSummaryOut,
    AdminReviewRequest,
    AdminTaskReviewRequest,
    DomainTaskOut,
    SubmissionOut,
    TaskSubmissionOut,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Panel"])


def _generate_certificate_id(db: Session) -> str:
    year = date.today().year
    prefix = f"KR-{year}-"
    existing = (
        db.query(Enrollment.certificate_id)
        .filter(Enrollment.certificate_id.like(f"{prefix}%"))
        .all()
    )
    max_seq = 0
    for (cid,) in existing:
        if not cid:
            continue
        try:
            seq = int(cid.split("-")[-1])
            if seq > max_seq:
                max_seq = seq
        except (ValueError, IndexError):
            continue
    return f"{prefix}{max_seq + 1:04d}"


def _serialize_admin_enrollment(e: Enrollment) -> AdminEnrollmentOut:
    latest = e.submissions[0] if e.submissions else None
    req_count = required_tasks_for_duration(e.duration_days)
    task_subs = sorted(
        [t for t in (e.task_submissions or []) if t.task_level <= req_count],
        key=lambda t: t.task_level,
    )
    dom_tasks = sorted(
        [t for t in (e.domain.tasks or []) if t.level <= req_count],
        key=lambda t: t.level,
    )
    verified_count = sum(1 for t in task_subs if t.status in ("AUTO_APPROVED", "APPROVED"))
    changes_count = sum(1 for t in task_subs if t.status == "CHANGES_REQUESTED")
    pay_status, cert_price, cert_unlocked = compute_payment_state(e)
    return AdminEnrollmentOut(
        id=e.id,
        enrollment_id=e.enrollment_id,
        student_id=e.user.id,
        student_name=e.user.name,
        student_email=e.user.email,
        student_mobile=e.user.mobile_number,
        college_name=e.user.college_name,
        domain_id=e.domain.id,
        domain_title=e.domain.title,
        domain_slug=e.domain.slug,
        domain_tasks=[DomainTaskOut.model_validate(t) for t in dom_tasks],
        duration_days=e.duration_days,
        start_date=e.start_date,
        end_date=e.end_date,
        status=e.status,
        certificate_id=e.certificate_id,
        certificate_issued_at=e.certificate_issued_at,
        payment_status=pay_status,
        certificate_price=cert_price,
        certificate_unlocked=cert_unlocked,
        admin_feedback=e.admin_feedback,
        linkedin_shared=bool(e.linkedin_shared),
        linkedin_status=e.linkedin_status or "pending",
        linkedin_post_url=e.linkedin_post_url,
        linkedin_screenshot_path=e.linkedin_screenshot_path,
        linkedin_submitted_at=e.linkedin_submitted_at,
        latest_submission=SubmissionOut.model_validate(latest) if latest else None,
        task_submissions=[TaskSubmissionOut.model_validate(t) for t in task_subs],
        required_tasks_count=req_count,
        verified_tasks_count=verified_count,
        submitted_tasks_count=len(task_subs),
        changes_requested_count=changes_count,
        created_at=e.created_at,
        updated_at=e.updated_at,
    )


def _load_admin_enrollment(enrollment_id: int, db: Session) -> Enrollment:
    enrollment = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.user),
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
            joinedload(Enrollment.task_submissions),
        )
        .filter(Enrollment.id == enrollment_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found."
        )
    return enrollment


@router.get("/metrics", response_model=AdminMetrics)
def get_admin_metrics(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_students = db.query(User).filter(User.role == "student").count()
    total_enrollments = db.query(Enrollment).count()
    enrolled_only = db.query(Enrollment).filter(Enrollment.status == "enrolled").count()
    pending_reviews = db.query(Enrollment).filter(Enrollment.status == "submitted").count()
    approved_certificates = (
        db.query(Enrollment).filter(Enrollment.status == "approved").count()
    )
    rejected_count = db.query(Enrollment).filter(Enrollment.status == "rejected").count()

    return AdminMetrics(
        total_students=total_students,
        total_enrollments=total_enrollments,
        enrolled_only=enrolled_only,
        pending_reviews=pending_reviews,
        approved_certificates=approved_certificates,
        rejected_count=rejected_count,
    )


@router.get("/enrollments", response_model=list[AdminEnrollmentOut])
def list_all_enrollments(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.user),
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
            joinedload(Enrollment.task_submissions),
        )
        .order_by(Enrollment.updated_at.desc())
    )

    if status_filter and status_filter != "all":
        query = query.filter(Enrollment.status == status_filter)

    rows = query.all()

    if search and search.strip():
        q = search.strip().lower()
        rows = [
            e
            for e in rows
            if q in e.user.name.lower()
            or q in e.user.email.lower()
            or q in e.user.college_name.lower()
            or q in e.domain.title.lower()
            or q in e.enrollment_id.lower()
            or (e.certificate_id and q in e.certificate_id.lower())
        ]

    return [_serialize_admin_enrollment(e) for e in rows]


@router.post("/enrollments/{enrollment_id}/review", response_model=AdminEnrollmentOut)
def review_enrollment(
    enrollment_id: int,
    payload: AdminReviewRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    enrollment = _load_admin_enrollment(enrollment_id, db)

    was_approved = enrollment.status == "approved" and bool(enrollment.certificate_id)
    if payload.action == "approve":
        enrollment.status = "approved"
        if enrollment.linkedin_shared:
            enrollment.linkedin_status = "verified"
        if not enrollment.certificate_id:
            enrollment.certificate_id = _generate_certificate_id(db)
        if not enrollment.certificate_issued_at:
            enrollment.certificate_issued_at = datetime.now(timezone.utc)
        pay_status, _, _ = compute_payment_state(enrollment)
        enrollment.payment_status = pay_status
        enrollment.admin_feedback = (
            payload.feedback.strip()
            if payload.feedback and payload.feedback.strip()
            else "Approved! Congratulations on completing your Korenta Technologies internship."
        )
    else:
        enrollment.status = "rejected"
        enrollment.certificate_id = None
        enrollment.certificate_issued_at = None
        enrollment.admin_feedback = (
            payload.feedback.strip()
            if payload.feedback and payload.feedback.strip()
            else "Please review your task deliverables, update the links, and resubmit."
        )

    db.commit()
    db.refresh(enrollment)
    if payload.action == "approve" and not was_approved and enrollment.certificate_id:
        send_completion_certificate_email(
            to_email=enrollment.user.email,
            student_name=enrollment.user.name,
            domain_title=enrollment.domain.title,
            duration_days=enrollment.duration_days,
            enrollment_id=enrollment.enrollment_id,
            certificate_id=enrollment.certificate_id,
            issue_date=(
                enrollment.certificate_issued_at.date()
                if enrollment.certificate_issued_at
                else date.today()
            ),
        )
    return _serialize_admin_enrollment(_load_admin_enrollment(enrollment.id, db))


@router.post("/enrollments/{enrollment_id}/approve-all", response_model=AdminEnrollmentOut)
def approve_all_and_issue_certificate(
    enrollment_id: int,
    payload: AdminApproveAllRequest = AdminApproveAllRequest(),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """1-click approve all submitted tasks for a student's track and issue their Certificate ID."""
    enrollment = _load_admin_enrollment(enrollment_id, db)
    was_approved = enrollment.status == "approved" and bool(enrollment.certificate_id)

    for task_sub in enrollment.task_submissions:
        task_sub.status = "APPROVED"
        task_sub.verification_reason = (
            "Approved by Korenta Technologies reviewer during final verification."
        )
        task_sub.checked_at = datetime.now(timezone.utc)

    enrollment.status = "approved"
    if enrollment.linkedin_shared:
        enrollment.linkedin_status = "verified"
    if not enrollment.certificate_id:
        enrollment.certificate_id = _generate_certificate_id(db)
    if not enrollment.certificate_issued_at:
        enrollment.certificate_issued_at = datetime.now(timezone.utc)

    pay_status, _, _ = compute_payment_state(enrollment)
    enrollment.payment_status = pay_status

    enrollment.admin_feedback = (
        payload.feedback.strip()
        if payload.feedback and payload.feedback.strip()
        else "All tasks approved! Congratulations on earning your verified Korenta Technologies certificate."
    )

    db.commit()
    if not was_approved and enrollment.certificate_id:
        send_completion_certificate_email(
            to_email=enrollment.user.email,
            student_name=enrollment.user.name,
            domain_title=enrollment.domain.title,
            duration_days=enrollment.duration_days,
            enrollment_id=enrollment.enrollment_id,
            certificate_id=enrollment.certificate_id,
            issue_date=(
                enrollment.certificate_issued_at.date()
                if enrollment.certificate_issued_at
                else date.today()
            ),
        )
    return _serialize_admin_enrollment(_load_admin_enrollment(enrollment.id, db))


@router.post(
    "/enrollments/{enrollment_id}/tasks/{task_level}/review",
    response_model=AdminEnrollmentOut,
)
def review_single_task(
    enrollment_id: int,
    task_level: int,
    payload: AdminTaskReviewRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Approve or request changes on an individual milestone task (1-5 for 1M, 1-6 for 3M)."""
    enrollment = _load_admin_enrollment(enrollment_id, db)
    max_level = required_tasks_for_duration(enrollment.duration_days)
    if task_level < 1 or task_level > max_level:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Task level must be between 1 and {max_level} for this {enrollment.duration_days}-day track.",
        )
    task_sub = (
        db.query(TaskSubmission)
        .filter(
            TaskSubmission.enrollment_id == enrollment.id,
            TaskSubmission.task_level == task_level,
        )
        .first()
    )
    if not task_sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No submission found for Task {task_level}.",
        )

    now = datetime.now(timezone.utc)
    if payload.action == "approve":
        task_sub.status = "APPROVED"
        task_sub.verification_reason = (
            payload.feedback.strip()
            if payload.feedback and payload.feedback.strip()
            else "Approved by Korenta Technologies reviewer."
        )
    else:
        task_sub.status = "CHANGES_REQUESTED"
        task_sub.verification_reason = (
            payload.feedback.strip()
            if payload.feedback and payload.feedback.strip()
            else "Changes requested by reviewer. Please update your repository/links and resubmit."
        )
    task_sub.checked_at = now
    db.commit()
    return _serialize_admin_enrollment(_load_admin_enrollment(enrollment.id, db))


@router.patch(
    "/enrollments/{enrollment_id}/payment-status",
    response_model=AdminEnrollmentOut,
)
def update_certificate_payment_status(
    enrollment_id: int,
    payload: AdminPaymentStatusUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Update certificate payment_status (FREE | PENDING | PAID) for future payment verification."""
    enrollment = _load_admin_enrollment(enrollment_id, db)
    enrollment.payment_status = payload.payment_status
    db.commit()
    return _serialize_admin_enrollment(_load_admin_enrollment(enrollment.id, db))


@router.get("/referrals", response_model=list[AdminReferralSummaryOut])
def list_admin_referrals(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Return every referrer with their code, verified referral count, and total signups."""
    referred_users = (
        db.query(User)
        .options(joinedload(User.enrollments))
        .filter(User.referred_by.isnot(None), User.referred_by != "")
        .all()
    )
    if not referred_users:
        return []

    counts_by_code: dict[str, dict[str, int]] = {}
    for u in referred_users:
        code = u.referred_by.strip().upper()
        bucket = counts_by_code.setdefault(code, {"verified": 0, "total": 0})
        bucket["total"] += 1
        if is_referred_user_verified(u):
            bucket["verified"] += 1

    referrers = (
        db.query(User)
        .filter(User.referral_code.in_(list(counts_by_code.keys())))
        .all()
    )
    summaries = []
    for ref_user in referrers:
        code = (ref_user.referral_code or "").upper()
        bucket = counts_by_code.get(code, {"verified": 0, "total": 0})
        summaries.append(
            AdminReferralSummaryOut(
                user_id=ref_user.id,
                name=ref_user.name,
                email=ref_user.email,
                college_name=ref_user.college_name,
                referral_code=ref_user.referral_code,
                verified_count=bucket["verified"],
                total_count=bucket["total"],
                target_count=TARGET_REFERRALS,
                milestone_reached=bucket["verified"] >= TARGET_REFERRALS,
            )
        )
    summaries.sort(key=lambda s: (-s.verified_count, -s.total_count, s.name.lower()))
    return summaries
