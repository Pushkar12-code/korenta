from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Domain, Enrollment, User
from app.schemas import DomainOut, DomainTaskOut, PlatformStats

router = APIRouter(prefix="/api", tags=["Domains & Stats"])


def serialize_domain(domain: Domain) -> DomainOut:
    return DomainOut(
        id=domain.id,
        slug=domain.slug,
        title=domain.title,
        category=getattr(domain, "category", None) or "Development",
        short_description=domain.short_description,
        description=domain.description,
        icon_name=domain.icon_name,
        accent_color=domain.accent_color,
        skills=[s.strip() for s in domain.skills.split(",") if s.strip()],
        durations=[int(d.strip()) for d in domain.durations.split(",") if d.strip()],
        tasks=[
            DomainTaskOut.model_validate(t)
            for t in sorted(domain.tasks, key=lambda x: x.level)
        ],
    )


@router.get("/domains", response_model=list[DomainOut])
def list_domains(db: Session = Depends(get_db)):
    domains = (
        db.query(Domain)
        .options(joinedload(Domain.tasks))
        .order_by(Domain.display_order.asc())
        .all()
    )
    return [serialize_domain(d) for d in domains]


@router.get("/domains/{slug}", response_model=DomainOut)
def get_domain(slug: str, db: Session = Depends(get_db)):
    domain = (
        db.query(Domain)
        .options(joinedload(Domain.tasks))
        .filter(Domain.slug == slug)
        .first()
    )
    if not domain:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Domain not found.",
        )
    return serialize_domain(domain)


@router.get("/stats", response_model=PlatformStats)
def get_platform_stats(db: Session = Depends(get_db)):
    enrolled_interns = db.query(User).filter(User.role == "student").count()
    domains_count = db.query(Domain).count()
    certificates_issued = (
        db.query(Enrollment)
        .filter(Enrollment.status == "approved", Enrollment.certificate_id.isnot(None))
        .count()
    )
    active_submissions = (
        db.query(Enrollment).filter(Enrollment.status == "submitted").count()
    )
    return PlatformStats(
        enrolled_interns=enrolled_interns,
        domains_count=domains_count,
        certificates_issued=certificates_issued,
        active_submissions=active_submissions,
    )
