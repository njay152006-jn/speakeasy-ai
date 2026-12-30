from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import CommunicationHistory, EmergencyContact, User
from ..schemas import EmergencyContactCreate

router = APIRouter(prefix="/api/emergency", tags=["Emergency Assistance"])

EMERGENCY_PRESETS = [
    "I need immediate help.",
    "Please call my family.",
    "I need medical assistance.",
    "I am feeling unwell.",
    "I cannot communicate verbally.",
]


class EmergencyTriggerRequest(BaseModel):
    message: str


@router.get("/presets")
def get_emergency_presets():
    return {"presets": EMERGENCY_PRESETS}


@router.get("/contacts")
def list_contacts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contacts = db.query(EmergencyContact).filter(EmergencyContact.user_id == current_user.id).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "relationship_label": c.relationship_label,
            "phone": c.phone,
            "email": c.email,
            "is_primary": c.is_primary,
        }
        for c in contacts
    ]


@router.post("/contacts", status_code=201)
def add_contact(
    payload: EmergencyContactCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    contact = EmergencyContact(user_id=current_user.id, **payload.dict())
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return {
        "id": contact.id,
        "name": contact.name,
        "relationship_label": contact.relationship_label,
        "phone": contact.phone,
        "email": contact.email,
        "is_primary": contact.is_primary,
    }


@router.delete("/contacts/{contact_id}")
def delete_contact(contact_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = (
        db.query(EmergencyContact)
        .filter(EmergencyContact.id == contact_id, EmergencyContact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    db.delete(contact)
    db.commit()
    return {"deleted": True}


@router.post("/trigger")
def trigger_emergency_log(
    payload: EmergencyTriggerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.add(
        CommunicationHistory(
            user_id=current_user.id,
            source_module="emergency",
            message_text=payload.message,
            language="en",
        )
    )
    db.commit()
    return {
        "logged": True,
        "dispatched_external": False,
        "message": payload.message,
        "notice": (
            "Emergency message spoken and logged locally. No external SMS/call service is configured, "
            "so please dial your emergency contact or local emergency number (e.g., 112 in India) directly."
        ),
    }
