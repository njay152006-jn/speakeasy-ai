import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import create_access_token, get_current_user, hash_password, verify_password
from ..database import get_db
from ..models import User, UserProfile, VoiceSetting
from ..schemas import UserLogin, UserProfileUpdate, UserRegister

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "username": user.username,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat(),
        "profile": {
            "full_name": user.profile.full_name if user.profile else "",
            "preferred_language": user.profile.preferred_language if user.profile else "en",
            "communication_mode": user.profile.communication_mode if user.profile else "multimodal",
            "accessibility_font_size": user.profile.accessibility_font_size if user.profile else "md",
            "high_contrast": user.profile.high_contrast if user.profile else False,
            "bio": user.profile.bio if user.profile else "",
        },
    }


def _generate_unique_username(email: str, requested: str | None, db: Session) -> str:
    if requested:
        if db.query(User).filter(User.username == requested).first():
            raise HTTPException(status_code=400, detail="Username is already taken")
        return requested
    base = re.sub(r"[^a-zA-Z0-9_-]", "", email.split("@")[0]).lower() or "user"
    candidate = base[:40]
    suffix = 1
    while db.query(User).filter(User.username == candidate).first():
        candidate = f"{base[:34]}_{suffix}"
        suffix += 1
    return candidate


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    username = _generate_unique_username(payload.email, payload.username, db)

    # Always assign the 'user' role automatically — never allow role selection on public registration
    user = User(
        email=payload.email,
        username=username,
        password_hash=hash_password(payload.password),
        role="user",
        is_active=True,
    )
    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        full_name=payload.full_name,
        preferred_language=payload.preferred_language or "en",
    )
    voice = VoiceSetting(user_id=user.id)
    db.add(profile)
    db.add(voice)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.username, user.role)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login")
def login(payload: UserLogin, db: Session = Depends(get_db)):
    raw_identifier = (payload.email or payload.email_or_username or "").strip()
    identifier_lower = raw_identifier.lower()
    user = (
        db.query(User)
        .filter((User.email == identifier_lower) | (User.username == raw_identifier))
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Your account has been deactivated. Please contact an administrator.")

    # Verify the selected login portal matches the account's actual role in the database
    if payload.expected_role == "admin" and user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="This account does not have administrator privileges. Please switch to User Login.",
        )
    if payload.expected_role == "user" and user.role == "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator accounts must sign in using Admin Login.",
        )

    token = create_access_token(user.id, user.username, user.role)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/profile")
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    for field, value in payload.dict(exclude_unset=True).items():
        setattr(profile, field, value)

    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)
