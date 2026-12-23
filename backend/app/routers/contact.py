from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.models import ContactMessage, User
from app.schemas import (
    ContactMessageCreate,
    ContactMessageOut,
    ContactMessageStatusUpdate,
)

router = APIRouter(tags=["Contact"])


@router.post("/api/contact", response_model=ContactMessageOut, status_code=status.HTTP_201_CREATED)
def submit_contact_message(
    payload: ContactMessageCreate,
    db: Session = Depends(get_db),
):
    """Public contact form submission stored for Founder/CHRO review in /admin."""
    msg = ContactMessage(
        name=payload.name,
        email=payload.email,
        subject=payload.subject,
        message=payload.message,
        status="new",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return ContactMessageOut.model_validate(msg)


@router.get("/api/admin/contacts", response_model=list[ContactMessageOut])
def list_contact_messages(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()
    return [ContactMessageOut.model_validate(r) for r in rows]


@router.patch("/api/admin/contacts/{message_id}", response_model=ContactMessageOut)
def update_contact_status(
    message_id: int,
    payload: ContactMessageStatusUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    msg = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not msg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact message not found.",
        )
    msg.status = payload.status
    db.commit()
    db.refresh(msg)
    return ContactMessageOut.model_validate(msg)
