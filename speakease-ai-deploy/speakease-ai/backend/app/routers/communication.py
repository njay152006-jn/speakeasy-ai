import json
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..config import UPLOAD_DIR
from ..database import get_db
from ..models import (
    Category,
    CommunicationCard,
    CommunicationHistory,
    CustomCard,
    FavoriteMessage,
    User,
)
from ..schemas import CommunicationHistoryCreate, CustomCardCreate, FavoriteCreate

router = APIRouter(prefix="/api", tags=["Communication"])


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).order_by(Category.sort_order.asc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "icon": c.icon,
            "color": c.color,
            "description": c.description,
        }
        for c in cats
    ]


@router.get("/cards")
def list_cards(category_slug: str = "", db: Session = Depends(get_db)):
    query = db.query(CommunicationCard).filter(CommunicationCard.is_active == True)
    if category_slug:
        cat = db.query(Category).filter(Category.slug == category_slug).first()
        if cat:
            query = query.filter(CommunicationCard.category_id == cat.id)
    cards = query.all()
    return [
        {
            "id": card.id,
            "category_id": card.category_id,
            "category_slug": card.category.slug if card.category else "",
            "category_name": card.category.name if card.category else "",
            "label": card.label,
            "word_token": card.word_token,
            "sentence_template": card.sentence_template,
            "emoji_or_icon": card.emoji_or_icon,
            "image_url": card.image_url,
            "translations": json.loads(card.translations_json or "{}"),
        }
        for card in cards
    ]


@router.post("/cards/build-sentence")
def build_picture_sentence(tokens: list[str]):
    cleaned = [t.strip().lower() for t in tokens if t.strip()]
    if not cleaned:
        return {"sentence": ""}
    token_set = set(cleaned)
    if {"water", "please", "give"}.issubset(token_set) or ({"water", "give"}.issubset(token_set)):
        return {"sentence": "Please give me water."}
    if {"food", "please", "give"}.issubset(token_set) or ({"food", "hungry"}.issubset(token_set)):
        return {"sentence": "I am hungry. Please give me food."}
    if {"help", "please"}.issubset(token_set) or "help" in token_set:
        return {"sentence": "Please help me."}
    if {"doctor", "pain"}.issubset(token_set):
        return {"sentence": "I am in pain. I need a doctor."}
    joined = " ".join(cleaned)
    if "please" in token_set:
        return {"sentence": f"Please {joined.replace('please', '').strip()}.".replace("  ", " ")}
    return {"sentence": f"{joined.capitalize()}."}


@router.get("/custom-cards")
def get_custom_cards(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cards = db.query(CustomCard).filter(CustomCard.user_id == current_user.id).order_by(CustomCard.id.desc()).all()
    return [
        {
            "id": c.id,
            "label": c.label,
            "spoken_text": c.spoken_text,
            "category_name": c.category_name,
            "emoji": c.emoji,
            "image_url": c.image_url,
        }
        for c in cards
    ]


@router.post("/custom-cards", status_code=201)
def create_custom_card(
    payload: CustomCardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    card = CustomCard(user_id=current_user.id, **payload.dict())
    db.add(card)
    db.commit()
    db.refresh(card)
    return {
        "id": card.id,
        "label": card.label,
        "spoken_text": card.spoken_text,
        "category_name": card.category_name,
        "emoji": card.emoji,
        "image_url": card.image_url,
    }


@router.delete("/custom-cards/{card_id}")
def delete_custom_card(card_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    card = db.query(CustomCard).filter(CustomCard.id == card_id, CustomCard.user_id == current_user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Custom card not found")
    db.delete(card)
    db.commit()
    return {"deleted": True}


@router.post("/upload-image")
async def upload_card_image(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    ext = Path(file.filename or "img.png").suffix.lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Unsupported image format")
    filename = f"{current_user.id}_{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / filename
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5 MB)")
    dest.write_bytes(content)
    return {"image_url": f"/uploads/{filename}"}


@router.get("/favorites")
def list_favorites(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    favs = db.query(FavoriteMessage).filter(FavoriteMessage.user_id == current_user.id).order_by(FavoriteMessage.id.desc()).all()
    return [
        {
            "id": f.id,
            "title": f.title,
            "message_text": f.message_text,
            "category": f.category,
            "language": f.language,
            "created_at": f.created_at.isoformat(),
        }
        for f in favs
    ]


@router.post("/favorites", status_code=201)
def create_favorite(
    payload: FavoriteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = FavoriteMessage(user_id=current_user.id, **payload.dict())
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return {
        "id": fav.id,
        "title": fav.title,
        "message_text": fav.message_text,
        "category": fav.category,
        "language": fav.language,
        "created_at": fav.created_at.isoformat(),
    }


@router.delete("/favorites/{fav_id}")
def delete_favorite(fav_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    fav = db.query(FavoriteMessage).filter(FavoriteMessage.id == fav_id, FavoriteMessage.user_id == current_user.id).first()
    if not fav:
        raise HTTPException(status_code=404, detail="Favorite not found")
    db.delete(fav)
    db.commit()
    return {"deleted": True}


@router.get("/history")
def list_history(limit: int = 50, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = (
        db.query(CommunicationHistory)
        .filter(CommunicationHistory.user_id == current_user.id)
        .order_by(CommunicationHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": h.id,
            "source_module": h.source_module,
            "message_text": h.message_text,
            "language": h.language,
            "created_at": h.created_at.isoformat(),
        }
        for h in items
    ]


@router.post("/history", status_code=201)
def add_history(
    payload: CommunicationHistoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = CommunicationHistory(user_id=current_user.id, **payload.dict())
    db.add(item)
    db.commit()
    db.refresh(item)
    return {
        "id": item.id,
        "source_module": item.source_module,
        "message_text": item.message_text,
        "language": item.language,
        "created_at": item.created_at.isoformat(),
    }
