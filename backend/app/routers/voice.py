from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import User, VoiceSetting
from ..schemas import VoiceSettingUpdate

router = APIRouter(prefix="/api/voice", tags=["Voice Settings"])


@router.get("/settings")
def get_voice_settings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    vs = current_user.voice_settings
    if not vs:
        vs = VoiceSetting(user_id=current_user.id)
        db.add(vs)
        db.commit()
        db.refresh(vs)
    return {
        "language": vs.language,
        "preferred_voice_name": vs.preferred_voice_name,
        "preferred_gender": vs.preferred_gender,
        "rate": vs.rate,
        "pitch": vs.pitch,
        "volume": vs.volume,
    }


@router.put("/settings")
def update_voice_settings(
    payload: VoiceSettingUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vs = current_user.voice_settings
    if not vs:
        vs = VoiceSetting(user_id=current_user.id)
        db.add(vs)
    for field, value in payload.dict(exclude_unset=True).items():
        setattr(vs, field, value)
    db.commit()
    db.refresh(vs)
    return {
        "language": vs.language,
        "preferred_voice_name": vs.preferred_voice_name,
        "preferred_gender": vs.preferred_gender,
        "rate": vs.rate,
        "pitch": vs.pitch,
        "volume": vs.volume,
    }
