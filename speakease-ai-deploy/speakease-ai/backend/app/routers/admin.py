from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from ..auth import hash_password, require_admin
from ..database import get_db
from ..models import (
    Category,
    CommunicationCard,
    CommunicationHistory,
    CustomCard,
    FavoriteMessage,
    SignLanguageResource,
    SignRecognitionHistory,
    User,
    UserProfile,
    VoiceSetting,
)
from ..schemas import (
    AdminAccountCreate,
    AdminCardCreate,
    AdminCategoryCreate,
    AdminISLResourceCreate,
    AdminISLResourceUpdate,
    AdminRoleUpdate,
)
from ..services.isl_classifier import SUPPORTED_ISL_SIGNS

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])


def _serialize_admin_user(u: User, db: Session) -> dict:
    rec_count = db.query(SignRecognitionHistory).filter(SignRecognitionHistory.user_id == u.id).count()
    comm_count = db.query(CommunicationHistory).filter(CommunicationHistory.user_id == u.id).count()
    return {
        "id": u.id,
        "email": u.email,
        "username": u.username,
        "full_name": u.profile.full_name if u.profile else "",
        "preferred_language": u.profile.preferred_language if u.profile else "en",
        "communication_mode": u.profile.communication_mode if u.profile else "multimodal",
        "bio": u.profile.bio if u.profile else "",
        "role": u.role,
        "is_active": u.is_active,
        "created_at": u.created_at.isoformat(),
        "recognition_count": rec_count,
        "communication_count": comm_count,
    }




@router.post("/admins", status_code=201)
def create_admin_account(payload: AdminAccountCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    username = payload.username.strip() if payload.username and payload.username.strip() else email.split("@")[0]
    base = username[:40]
    candidate = base
    suffix = 1
    while db.query(User).filter(User.username == candidate).first():
        candidate = f"{base[:34]}_{suffix}"
        suffix += 1
    user = User(email=email, username=candidate, password_hash=hash_password(payload.password), role="admin", is_active=True)
    db.add(user)
    db.flush()
    db.add(UserProfile(user_id=user.id, full_name=payload.full_name.strip()))
    db.add(VoiceSetting(user_id=user.id))
    db.commit()
    db.refresh(user)
    return {"id": user.id, "email": user.email, "username": user.username, "full_name": payload.full_name.strip(), "role": user.role, "is_active": user.is_active}


@router.get("/stats")
def get_admin_stats(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_admins = db.query(User).filter(User.role == "admin").count()
    return {
        "total_users": total_users,
        "active_users": active_users,
        "inactive_users": total_users - active_users,
        "total_admins": total_admins,
        "total_categories": db.query(Category).count(),
        "total_cards": db.query(CommunicationCard).count(),
        "total_isl_resources": db.query(SignLanguageResource).count(),
        "total_supported_vocabulary": len(SUPPORTED_ISL_SIGNS),
        "total_communications": db.query(CommunicationHistory).count(),
        "total_sign_recognitions": db.query(SignRecognitionHistory).count(),
    }


@router.get("/system-status")
def get_system_status(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    alphabet_count = db.query(SignLanguageResource).filter(SignLanguageResource.resource_type == "alphabet").count()
    word_count = db.query(SignLanguageResource).filter(SignLanguageResource.resource_type == "word").count()
    phrase_count = db.query(SignLanguageResource).filter(SignLanguageResource.resource_type == "phrase").count()
    return {
        "status": "online",
        "auth_mode": "JWT (HS256) + Live DB Role Verification",
        "supported_live_signs": len(SUPPORTED_ISL_SIGNS),
        "alphabet_resources": alphabet_count,
        "word_resources": word_count,
        "phrase_resources": phrase_count,
        "total_categories": db.query(Category).count(),
        "total_cards": db.query(CommunicationCard).count(),
        "total_favorites": db.query(FavoriteMessage).count(),
        "total_custom_cards": db.query(CustomCard).count(),
        "total_recognition_sessions": db.query(SignRecognitionHistory).count(),
        "total_communications": db.query(CommunicationHistory).count(),
    }


@router.get("/activity")
def get_recent_activity(
    limit: int = Query(20, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SignRecognitionHistory)
        .order_by(SignRecognitionHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    items = []
    for row in rows:
        owner = db.query(User).filter(User.id == row.user_id).first()
        items.append({
            "id": row.id,
            "user_email": owner.email if owner else "deleted",
            "user_name": owner.profile.full_name if (owner and owner.profile and owner.profile.full_name) else (owner.username if owner else "—"),
            "recognized_sign": row.recognized_sign,
            "mode": row.mode,
            "confidence": row.confidence,
            "practice_result": row.practice_result,
            "created_at": row.created_at.isoformat(),
        })
    return {"recent_recognitions": items}


@router.get("/vocabulary")
def get_admin_vocabulary(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    resources = db.query(SignLanguageResource).order_by(SignLanguageResource.word_or_letter.asc()).all()
    live_res_map = {r.word_or_letter.lower(): r for r in resources}
    items = []
    for s in SUPPORTED_ISL_SIGNS:
        matched = live_res_map.get(s["sign"].lower())
        items.append({
            **s,
            "resource_id": matched.id if matched else None,
            "is_linked_resource": matched is not None,
        })
    return {
        "supported_signs": items,
        "total_supported_live": len(SUPPORTED_ISL_SIGNS),
    }


@router.get("/users")
def list_users(
    search: Optional[str] = Query(None, description="Search users by full name, username, or email"),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(User).outerjoin(UserProfile, User.id == UserProfile.user_id)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.email.ilike(pattern),
                User.username.ilike(pattern),
                UserProfile.full_name.ilike(pattern),
            )
        )
    users = query.order_by(User.id.asc()).all()
    return [_serialize_admin_user(u, db) for u in users]


@router.get("/users/{user_id}")
def get_user_detail(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return _serialize_admin_user(user, db)


@router.patch("/users/{user_id}/toggle-active")
def toggle_user_active(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account")
    if user.role == "admin" and user.is_active:
        remaining = db.query(User).filter(User.role == "admin", User.is_active.is_(True), User.id != user.id).count()
        if remaining == 0:
            raise HTTPException(status_code=400, detail="Cannot deactivate the last active administrator")
    user.is_active = not user.is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    payload: AdminRoleUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot change or revoke your own administrator role")
    if user.role == "admin" and payload.role == "user":
        remaining = db.query(User).filter(User.role == "admin", User.is_active.is_(True), User.id != user.id).count()
        if user.is_active and remaining == 0:
            raise HTTPException(status_code=400, detail="Cannot revoke the last active administrator")
    user.role = payload.role
    db.commit()
    return {"id": user.id, "role": user.role}


@router.delete("/users/{user_id}")
def delete_user(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")
    if user.role == "admin":
        raise HTTPException(status_code=403, detail="Revoke admin role before deleting this account")
    db.delete(user)
    db.commit()
    return {"deleted": True, "id": user_id}


@router.post("/categories", status_code=201)
def create_category(payload: AdminCategoryCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(Category).filter((Category.name == payload.name) | (Category.slug == payload.slug)).first():
        raise HTTPException(status_code=400, detail="Category name or slug already exists")
    cat = Category(**payload.dict())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "name": cat.name, "slug": cat.slug}


@router.post("/cards", status_code=201)
def create_card(payload: AdminCardCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    card = CommunicationCard(**payload.dict())
    db.add(card)
    db.commit()
    db.refresh(card)
    return {"id": card.id, "label": card.label}


@router.delete("/cards/{card_id}")
def delete_card(card_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    card = db.query(CommunicationCard).filter(CommunicationCard.id == card_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    db.delete(card)
    db.commit()
    return {"deleted": True}


@router.post("/isl-resources", status_code=201)
def create_isl_resource(payload: AdminISLResourceCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    res = SignLanguageResource(**payload.dict())
    db.add(res)
    db.commit()
    db.refresh(res)
    return {
        "id": res.id,
        "word_or_letter": res.word_or_letter,
        "resource_type": res.resource_type,
        "handedness": res.handedness,
        "instructions": res.instructions,
        "hand_shape_code": res.hand_shape_code,
        "source_name": res.source_name,
        "source_url": res.source_url,
        "is_supported_live": res.is_supported_live,
    }


@router.put("/isl-resources/{resource_id}")
def update_isl_resource(
    resource_id: int,
    payload: AdminISLResourceUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    res = db.query(SignLanguageResource).filter(SignLanguageResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="ISL resource not found")
    for field, value in payload.dict(exclude_unset=True).items():
        setattr(res, field, value)
    db.commit()
    db.refresh(res)
    return {
        "id": res.id,
        "word_or_letter": res.word_or_letter,
        "resource_type": res.resource_type,
        "handedness": res.handedness,
        "instructions": res.instructions,
        "hand_shape_code": res.hand_shape_code,
        "source_name": res.source_name,
        "source_url": res.source_url,
        "is_supported_live": res.is_supported_live,
    }


@router.delete("/isl-resources/{resource_id}")
def delete_isl_resource(resource_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    res = db.query(SignLanguageResource).filter(SignLanguageResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="ISL resource not found")
    db.delete(res)
    db.commit()
    return {"deleted": True}
