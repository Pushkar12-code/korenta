from datetime import date, datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.auth import require_admin
from app.database import get_db
from app.models import Domain, Enrollment, User
from app.schemas import (
    AdminEnrollmentOut,
    AdminMetrics,
    AdminReviewRequest,
    SubmissionOut,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Panel"])


def _generate_certificate_id(db: Session) -> str:
    year = date.today().year
    prefix = f"CM-{year}-"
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
    return AdminEnrollmentOut(
        id=e.id,
        enrollment_id=e.enrollment_id,
        student_name=e.user.name,
        student_email=e.user.email,
        college_name=e.user.college_name,
        domain_id=e.domain.id,
        domain_title=e.domain.title,
        domain_slug=e.domain.slug,
        duration_days=e.duration_days,
        start_date=e.start_date,
        end_date=e.end_date,
        status=e.status,
        certificate_id=e.certificate_id,
        certificate_issued_at=e.certificate_issued_at,
        admin_feedback=e.admin_feedback,
        linkedin_shared=bool(e.linkedin_shared),
        linkedin_status=e.linkedin_status or "pending",
        linkedin_post_url=e.linkedin_post_url,
        linkedin_screenshot_path=e.linkedin_screenshot_path,
        linkedin_submitted_at=e.linkedin_submitted_at,
        latest_submission=SubmissionOut.model_validate(latest) if latest else None,
        created_at=e.created_at,
        updated_at=e.updated_at,
    )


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
            joinedload(Enrollment.domain),
            joinedload(Enrollment.submissions),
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
    enrollment = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.user),
            joinedload(Enrollment.domain),
            joinedload(Enrollment.submissions),
        )
        .filter(Enrollment.id == enrollment_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found."
        )

    if payload.action == "approve":
        enrollment.status = "approved"
        if enrollment.linkedin_shared:
            enrollment.linkedin_status = "verified"
        if not enrollment.certificate_id:
            enrollment.certificate_id = _generate_certificate_id(db)
        if not enrollment.certificate_issued_at:
            enrollment.certificate_issued_at = datetime.now(timezone.utc)
        enrollment.admin_feedback = (
            payload.feedback.strip()
            if payload.feedback and payload.feedback.strip()
            else "Approved! Congratulations on completing your CodeMint Technologies internship."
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
    return _serialize_admin_enrollment(enrollment)
