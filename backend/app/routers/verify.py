from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Enrollment
from app.schemas import CertificateVerifyOut

router = APIRouter(prefix="/api/verify", tags=["Certificate Verification"])


def _format_duration(days: int) -> str:
    if days == 90:
        return "3 Months (90 Days)"
    if days == 30:
        return "1 Month (30 Days)"
    return f"{days} Days"


def _lookup_credential(raw_value: str, db: Session) -> CertificateVerifyOut:
    clean_id = (raw_value or "").strip().upper()
    if not clean_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid Certificate ID or Offer Letter Ref ID.",
        )

    # 1. Check issued Completion Certificates first (e.g., KR-2026-0001)
    cert_enrollment = (
        db.query(Enrollment)
        .options(joinedload(Enrollment.user), joinedload(Enrollment.domain))
        .filter(
            Enrollment.certificate_id.isnot(None),
            func.upper(Enrollment.certificate_id) == clean_id,
            Enrollment.status == "approved",
        )
        .first()
    )
    if cert_enrollment:
        issue_date = (
            cert_enrollment.certificate_issued_at.date()
            if cert_enrollment.certificate_issued_at
            else date.today()
        )
        duration_label = _format_duration(cert_enrollment.duration_days)
        return CertificateVerifyOut(
            verified=True,
            type="certificate",
            certificate_id=cert_enrollment.certificate_id,
            enrollment_id=cert_enrollment.enrollment_id,
            ref_id=cert_enrollment.enrollment_id,
            student_name=cert_enrollment.user.name,
            college_name=cert_enrollment.user.college_name,
            college=cert_enrollment.user.college_name,
            domain_title=cert_enrollment.domain.title,
            domain=cert_enrollment.domain.title,
            duration_days=cert_enrollment.duration_days,
            duration=duration_label,
            start_date=cert_enrollment.start_date,
            end_date=cert_enrollment.end_date,
            issue_date=issue_date,
            status="Verified & Authentic",
            issuer="Korenta Technologies",
        )

    # 2. Check Offer Letter Reference IDs (e.g., KR-OL-2026-0001)
    offer_enrollment = (
        db.query(Enrollment)
        .options(joinedload(Enrollment.user), joinedload(Enrollment.domain))
        .filter(func.upper(Enrollment.enrollment_id) == clean_id)
        .first()
    )
    if offer_enrollment:
        issue_date = (
            offer_enrollment.created_at.date()
            if offer_enrollment.created_at
            else offer_enrollment.start_date
        )
        duration_label = _format_duration(offer_enrollment.duration_days)
        return CertificateVerifyOut(
            verified=True,
            type="offer_letter",
            certificate_id=None,
            enrollment_id=offer_enrollment.enrollment_id,
            ref_id=offer_enrollment.enrollment_id,
            student_name=offer_enrollment.user.name,
            college_name=offer_enrollment.user.college_name,
            college=offer_enrollment.user.college_name,
            domain_title=offer_enrollment.domain.title,
            domain=offer_enrollment.domain.title,
            duration_days=offer_enrollment.duration_days,
            duration=duration_label,
            start_date=offer_enrollment.start_date,
            end_date=offer_enrollment.end_date,
            issue_date=issue_date,
            status="Issued / Valid",
            issuer="Korenta Technologies",
        )

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"No verified Certificate or Offer Letter found for '{clean_id}'.",
    )


@router.get("", response_model=CertificateVerifyOut)
def verify_by_query(
    id: Optional[str] = Query(default=None, description="Certificate ID or Offer Letter Ref ID"),
    ref: Optional[str] = Query(default=None, description="Offer Letter Reference ID"),
    db: Session = Depends(get_db),
):
    lookup_value = (id or ref or "").strip()
    if not lookup_value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide either ?id=<CERT_ID> or ?ref=<OFFER_LETTER_REF>.",
        )
    return _lookup_credential(lookup_value, db)


@router.get("/{certificate_id}", response_model=CertificateVerifyOut)
def verify_certificate(certificate_id: str, db: Session = Depends(get_db)):
    return _lookup_credential(certificate_id, db)
