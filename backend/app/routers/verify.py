from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Enrollment
from app.schemas import CertificateVerifyOut

router = APIRouter(prefix="/api/verify", tags=["Certificate Verification"])


@router.get("/{certificate_id}", response_model=CertificateVerifyOut)
def verify_certificate(certificate_id: str, db: Session = Depends(get_db)):
    clean_id = certificate_id.strip().upper()
    if not clean_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid Certificate ID.",
        )

    enrollment = (
        db.query(Enrollment)
        .options(joinedload(Enrollment.user), joinedload(Enrollment.domain))
        .filter(
            func.upper(Enrollment.certificate_id) == clean_id,
            Enrollment.status == "approved",
        )
        .first()
    )

    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Certificate ID '{clean_id}' was not found or is not verified.",
        )

    issue_date = (
        enrollment.certificate_issued_at.date()
        if enrollment.certificate_issued_at
        else date.today()
    )

    return CertificateVerifyOut(
        verified=True,
        certificate_id=enrollment.certificate_id,
        enrollment_id=enrollment.enrollment_id,
        student_name=enrollment.user.name,
        college_name=enrollment.user.college_name,
        domain_title=enrollment.domain.title,
        duration_days=enrollment.duration_days,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
        issue_date=issue_date,
        status="Verified & Authentic",
        issuer="CodeMint Technologies",
    )
