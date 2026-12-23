from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models import User
from app.routers.enrollments import _is_valid_linkedin_post_url
from app.schemas import ReferralStatsOut
from app.utils import generate_unique_referral_code

router = APIRouter(prefix="/api/referrals", tags=["Campus Ambassador & Referrals"])
settings = get_settings()

TARGET_REFERRALS = 20


def is_referred_user_verified(referred_user: User) -> bool:
    """Return True only if the referred student completed LinkedIn proof or was approved by admin."""
    for enr in referred_user.enrollments or []:
        if enr.status == "approved":
            return True
        if (
            enr.linkedin_shared
            and enr.linkedin_screenshot_path
            and enr.linkedin_post_url
            and _is_valid_linkedin_post_url(enr.linkedin_post_url.strip())
        ):
            return True
    return False


@router.get("/me", response_model=ReferralStatsOut)
def get_my_referrals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.referral_code:
        current_user.referral_code = generate_unique_referral_code(db, current_user.name)
        db.commit()
        db.refresh(current_user)

    referred_users = (
        db.query(User)
        .options(joinedload(User.enrollments))
        .filter(User.referred_by == current_user.referral_code)
        .order_by(User.created_at.desc())
        .all()
    )

    verified_flags = [(u, is_referred_user_verified(u)) for u in referred_users]
    verified_count = sum(1 for _, ok in verified_flags if ok)
    total_count = len(referred_users)

    public_origin = (settings.FRONTEND_URL or "").strip().rstrip("/")
    if (
        not public_origin
        or "codemint-frontend-eight.vercel.app" in public_origin
        or "korenta.vercel.app" in public_origin
    ):
        public_origin = "https://www.korenta.online"

    return ReferralStatsOut(
        referral_code=current_user.referral_code,
        referral_link=f"{public_origin}/apply?ref={current_user.referral_code}",
        referral_count=verified_count,
        total_referral_count=total_count,
        target_count=TARGET_REFERRALS,
        milestone_reached=verified_count >= TARGET_REFERRALS,
        referred_students=[
            {
                "name": u.name,
                "college_name": u.college_name,
                "joined_at": u.created_at.isoformat(),
                "verified": ok,
            }
            for u, ok in verified_flags[:10]
        ],
    )
