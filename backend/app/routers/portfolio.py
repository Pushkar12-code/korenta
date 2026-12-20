from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import get_db
from app.models import Domain, Enrollment, User
from app.schemas import PortfolioEnrollmentOut, PortfolioOut
from app.utils import build_linkedin_add_cert_url

router = APIRouter(prefix="/api/portfolio", tags=["Public Portfolio"])
settings = get_settings()


@router.get("/{username}", response_model=PortfolioOut)
def get_public_portfolio(username: str, db: Session = Depends(get_db)):
    clean_username = username.strip().lower()
    user = db.query(User).filter(User.username == clean_username).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Portfolio '@{clean_username}' not found.",
        )

    enrollments = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
        )
        .filter(Enrollment.user_id == user.id)
        .order_by(Enrollment.created_at.desc())
        .all()
    )

    items: list[PortfolioEnrollmentOut] = []
    has_verified = False
    for e in enrollments:
        latest = e.submissions[0] if e.submissions else None
        linkedin_add_url = None
        if e.status == "approved" and e.certificate_id:
            has_verified = True
            issue_dt = e.certificate_issued_at.date() if e.certificate_issued_at else date.today()
            linkedin_add_url = build_linkedin_add_cert_url(
                domain_title=e.domain.title,
                cert_id=e.certificate_id,
                issue_date=issue_dt,
                frontend_url=settings.FRONTEND_URL,
            )

        items.append(
            PortfolioEnrollmentOut(
                enrollment_id=e.enrollment_id,
                domain_title=e.domain.title,
                domain_slug=e.domain.slug,
                category=getattr(e.domain, "category", None) or "Development",
                duration_days=e.duration_days,
                start_date=e.start_date,
                end_date=e.end_date,
                status=e.status,
                task_count=6 if e.duration_days == 90 else 5,
                certificate_id=e.certificate_id,
                certificate_issued_at=e.certificate_issued_at,
                github_url=latest.github_url if latest else None,
                demo_url=latest.demo_url if latest else None,
                submission_notes=latest.notes if latest else None,
                linkedin_add_url=linkedin_add_url,
            )
        )

    return PortfolioOut(
        name=user.name,
        username=user.username,
        college_name=user.college_name,
        degree_branch=user.degree_branch,
        year_semester=user.year_semester,
        city_state=user.city_state,
        linkedin_url=user.linkedin_url,
        github_url=user.github_url,
        has_verified_cert=has_verified,
        enrollments=items,
    )
