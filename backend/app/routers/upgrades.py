from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_admin
from app.database import get_db
from app.models import Enrollment, UpgradeRequest, User
from app.schemas import (
    UpgradePlanOut,
    UpgradeRequestCreate,
    UpgradeRequestOut,
    UpgradeStatusUpdate,
)

router = APIRouter(tags=["Optional Upgrades"])

UPGRADE_PLANS: dict[str, dict] = {
    "fast_track_review": {
        "plan_key": "fast_track_review",
        "plan_name": "Fast-Track 24h Code Review",
        "amount_inr": 99,
        "tagline": "Priority evaluation + detailed engineering feedback scorecard.",
        "perks": [
            "Guaranteed 24-hour priority review",
            "Detailed written code quality scorecard",
            "UI/UX & README improvement checklist",
        ],
        "requires_address": False,
    },
    "pro_career_bundle": {
        "plan_key": "pro_career_bundle",
        "plan_name": "Pro Career Bundle",
        "amount_inr": 199,
        "tagline": "Stand out to recruiters with a co-signed LoR & portfolio polish.",
        "perks": [
            "Official Letter of Recommendation (LoR) PDF",
            "1-time Resume & LinkedIn headline checklist review",
            "GitHub README polish tips for all 5 tasks",
        ],
        "requires_address": False,
    },
    "printed_goodies_pack": {
        "plan_key": "printed_goodies_pack",
        "plan_name": "Printed Certificate + Goodies Pack",
        "amount_inr": 399,
        "tagline": "Laminated hardcopy credential + official CodeMint sticker pack shipped to you.",
        "perks": [
            "Laminated high-GSM hardcopy Certificate",
            "Official CodeMint vinyl sticker pack",
            "Tracked courier delivery across India",
        ],
        "requires_address": True,
    },
}


def _serialize_upgrade(u: UpgradeRequest) -> UpgradeRequestOut:
    return UpgradeRequestOut(
        id=u.id,
        user_id=u.user_id,
        student_name=u.user.name,
        student_email=u.user.email,
        enrollment_ref=u.enrollment.enrollment_id if u.enrollment else None,
        plan_key=u.plan_key,
        plan_name=u.plan_name,
        amount_inr=u.amount_inr,
        upi_reference=u.upi_reference,
        shipping_address=u.shipping_address,
        notes=u.notes,
        status=u.status,
        created_at=u.created_at,
        updated_at=u.updated_at,
    )


@router.get("/api/upgrades/plans", response_model=list[UpgradePlanOut])
def list_upgrade_plans():
    return [UpgradePlanOut(**plan) for plan in UPGRADE_PLANS.values()]


@router.post("/api/upgrades/request", response_model=UpgradeRequestOut, status_code=status.HTTP_201_CREATED)
def create_upgrade_request(
    payload: UpgradeRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = UPGRADE_PLANS.get(payload.plan_key)
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upgrade plan selected.",
        )

    if plan["requires_address"] and not (payload.shipping_address and payload.shipping_address.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shipping address is required for the Printed Certificate + Goodies Pack.",
        )

    enrollment_id = None
    if payload.enrollment_id is not None:
        enr = (
            db.query(Enrollment)
            .filter(
                Enrollment.id == payload.enrollment_id,
                Enrollment.user_id == current_user.id,
            )
            .first()
        )
        if not enr:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Linked enrollment not found.",
            )
        enrollment_id = enr.id

    req = UpgradeRequest(
        user_id=current_user.id,
        enrollment_id=enrollment_id,
        plan_key=plan["plan_key"],
        plan_name=plan["plan_name"],
        amount_inr=plan["amount_inr"],
        upi_reference=payload.upi_reference,
        shipping_address=(payload.shipping_address or "").strip() or None,
        notes=(payload.notes or "").strip() or None,
        status="pending",
    )
    db.add(req)
    db.commit()

    full = (
        db.query(UpgradeRequest)
        .options(joinedload(UpgradeRequest.user), joinedload(UpgradeRequest.enrollment))
        .filter(UpgradeRequest.id == req.id)
        .first()
    )
    return _serialize_upgrade(full)


@router.get("/api/upgrades/me", response_model=list[UpgradeRequestOut])
def get_my_upgrade_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(UpgradeRequest)
        .options(joinedload(UpgradeRequest.user), joinedload(UpgradeRequest.enrollment))
        .filter(UpgradeRequest.user_id == current_user.id)
        .order_by(UpgradeRequest.created_at.desc())
        .all()
    )
    return [_serialize_upgrade(r) for r in rows]


@router.get("/api/admin/upgrades", response_model=list[UpgradeRequestOut])
def list_all_upgrade_requests(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(UpgradeRequest)
        .options(joinedload(UpgradeRequest.user), joinedload(UpgradeRequest.enrollment))
        .order_by(UpgradeRequest.created_at.desc())
        .all()
    )
    return [_serialize_upgrade(r) for r in rows]


@router.patch("/api/admin/upgrades/{request_id}", response_model=UpgradeRequestOut)
def update_upgrade_status(
    request_id: int,
    payload: UpgradeStatusUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    req = (
        db.query(UpgradeRequest)
        .options(joinedload(UpgradeRequest.user), joinedload(UpgradeRequest.enrollment))
        .filter(UpgradeRequest.id == request_id)
        .first()
    )
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upgrade request not found.",
        )
    req.status = payload.status
    db.commit()
    db.refresh(req)
    return _serialize_upgrade(req)
