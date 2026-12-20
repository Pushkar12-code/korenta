from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models import User
from app.schemas import ReferralStatsOut
from app.utils import generate_unique_referral_code

router = APIRouter(prefix="/api/referrals", tags=["Campus Ambassador & Referrals"])
settings = get_settings()

TARGET_REFERRALS = 20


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
        .filter(User.referred_by == current_user.referral_code)
        .order_by(User.created_at.desc())
        .all()
    )
    count = len(referred_users)

    public_origin = (settings.FRONTEND_URL or "").strip().rstrip("/")
    if not public_origin or "codemint-frontend-eight.vercel.app" in public_origin or "korenta.vercel.app" in public_origin:
        public_origin = "https://www.korenta.online"

    return ReferralStatsOut(
        referral_code=current_user.referral_code,
        referral_link=f"{public_origin}/apply?ref={current_user.referral_code}",
        referral_count=count,
        target_count=TARGET_REFERRALS,
        milestone_reached=count >= TARGET_REFERRALS,
        referred_students=[
            {
                "name": u.name,
                "college_name": u.college_name,
                "joined_at": u.created_at.isoformat(),
            }
            for u in referred_users[:10]
        ],
    )
