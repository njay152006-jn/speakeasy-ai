from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import SignLanguageResource, SignRecognitionHistory, User
from ..schemas import ISLRecognizeRequest, TextToSignRequest
from ..services.isl_classifier import SUPPORTED_ISL_SIGNS, classify_isl_landmarks

router = APIRouter(prefix="/api/isl", tags=["Indian Sign Language"])


@router.get("/vocabulary")
def get_supported_vocabulary():
    return {
        "supported_signs": SUPPORTED_ISL_SIGNS,
        "total_supported_live": len(SUPPORTED_ISL_SIGNS),
        "scope_note": (
            "SpeakEase AI recognizes 16 static Indian Sign Language (ISL) gestures and letters using MediaPipe 21-point "
            "hand landmarks. Continuous dynamic ISL sentences require temporal sequence models trained on datasets such as "
            "AI4Bharat INCLUDE (https://zenodo.org/records/4010759) or ISLRTC resources (https://islrtc.nic.in/isl-dictionary/)."
        ),
    }


@router.get("/resources")
def get_isl_resources(resource_type: str = "", db: Session = Depends(get_db)):
    query = db.query(SignLanguageResource)
    if resource_type:
        query = query.filter(SignLanguageResource.resource_type == resource_type)
    items = query.order_by(SignLanguageResource.id.asc()).all()
    return [
        {
            "id": r.id,
            "word_or_letter": r.word_or_letter,
            "resource_type": r.resource_type,
            "handedness": r.handedness,
            "instructions": r.instructions,
            "hand_shape_code": r.hand_shape_code,
            "source_name": r.source_name,
            "source_url": r.source_url,
            "is_supported_live": r.is_supported_live,
        }
        for r in items
    ]


@router.post("/recognize")
def recognize_sign(
    payload: ISLRecognizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hands_dicts = [[{"x": p.x, "y": p.y, "z": p.z} for p in hand] for hand in payload.hands]
    result = classify_isl_landmarks(hands_dicts)

    practice_result = ""
    if payload.mode == "practice" and payload.target_sign:
        if not result["supported"]:
            practice_result = "not_recognized"
        elif result["sign"].lower() == payload.target_sign.lower():
            practice_result = "correct"
        else:
            practice_result = "try_again"

    if result["supported"]:
        db.add(
            SignRecognitionHistory(
                user_id=current_user.id,
                recognized_sign=result["sign"],
                confidence=result["confidence"],
                mode=payload.mode,
                target_sign=payload.target_sign or "",
                practice_result=practice_result,
            )
        )
        db.commit()

    return {**result, "mode": payload.mode, "practice_result": practice_result}


@router.get("/history")
def get_sign_history(limit: int = 30, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(SignRecognitionHistory)
        .filter(SignRecognitionHistory.user_id == current_user.id)
        .order_by(SignRecognitionHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id,
            "recognized_sign": r.recognized_sign,
            "confidence": r.confidence,
            "mode": r.mode,
            "target_sign": r.target_sign,
            "practice_result": r.practice_result,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/text-to-sign")
def text_to_sign(payload: TextToSignRequest, db: Session = Depends(get_db)):
    resources = db.query(SignLanguageResource).all()
    resource_map = {r.word_or_letter.lower(): r for r in resources}
    # Also map single-word aliases like "hello" -> "hello / namaste"
    alias_map = {
        "hello": "hello / namaste",
        "namaste": "hello / namaste",
        "hi": "hello / namaste",
        "thanks": "thank you",
        "i": "i / me",
        "me": "i / me",
    }

    words = [w.strip(".,!?;:\"'").lower() for w in payload.sentence.split() if w.strip(".,!?;:\"'")]
    steps = []
    for word in words:
        lookup = alias_map.get(word, word)
        if lookup in resource_map:
            r = resource_map[lookup]
            steps.append(
                {
                    "token": word,
                    "match_type": "isl_word",
                    "display_label": r.word_or_letter,
                    "handedness": r.handedness,
                    "instructions": r.instructions,
                    "hand_shape_code": r.hand_shape_code,
                    "source_name": r.source_name,
                    "source_url": r.source_url,
                }
            )
        else:
            # Alphabet fingerspelling fallback for unsupported words
            letters = []
            for ch in word.upper():
                if ch.isalpha():
                    r = resource_map.get(ch.lower())
                    letters.append(
                        {
                            "letter": ch,
                            "handedness": r.handedness if r else "two-handed (ISL standard)",
                            "instructions": r.instructions if r else f"Fingerspell ISL letter '{ch}' (see ISLRTC Online Basic ISL Course).",
                            "hand_shape_code": r.hand_shape_code if r else "open",
                            "source_url": r.source_url if r else "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/",
                        }
                    )
            steps.append(
                {
                    "token": word,
                    "match_type": "fingerspell_fallback",
                    "display_label": f"Fingerspell: {word.upper()}",
                    "letters": letters,
                    "source_name": "ISLRTC Online Basic ISL Course",
                    "source_url": "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/",
                }
            )

    return {
        "sentence": payload.sentence,
        "steps": steps,
        "note": "Indian Sign Language (ISL) has its own visual grammar; word-by-word and fingerspelling sequences are learning aids.",
    }
