from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, validator


class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: Optional[str] = None
    username: Optional[str] = None
    preferred_language: Optional[str] = "en"

    @validator("full_name")
    def validate_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters")
        return cleaned

    @validator("email")
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Invalid email address")
        return cleaned

    @validator("username")
    def validate_username(cls, v: Optional[str]) -> Optional[str]:
        if v is None or not v.strip():
            return None
        cleaned = v.strip()
        if len(cleaned) < 3 or not cleaned.replace("_", "").replace("-", "").isalnum():
            raise ValueError("Username must be at least 3 alphanumeric characters (underscores/hyphens allowed)")
        return cleaned

    @validator("confirm_password")
    def validate_confirm_password(cls, v: Optional[str], values: Dict[str, Any]) -> Optional[str]:
        if v is not None and "password" in values and v != values["password"]:
            raise ValueError("Passwords do not match")
        return v


class UserLogin(BaseModel):
    email: Optional[str] = None
    email_or_username: Optional[str] = None
    password: str = Field(..., min_length=1)
    expected_role: Optional[str] = None  # optional 'user' or 'admin' login portal check

    @validator("password")
    def validate_identifier_present(cls, v: str, values: Dict[str, Any]) -> str:
        if not (values.get("email") or values.get("email_or_username")):
            raise ValueError("Email address is required")
        return v

    @validator("expected_role")
    def validate_expected_role(cls, v: Optional[str]) -> Optional[str]:
        if v is None or not v.strip():
            return None
        cleaned = v.strip().lower()
        if cleaned not in ("user", "admin"):
            raise ValueError("expected_role must be 'user' or 'admin'")
        return cleaned


class UserProfileUpdate(BaseModel):
    # Role is intentionally excluded so users cannot escalate their own privileges
    full_name: Optional[str] = None
    preferred_language: Optional[str] = None
    communication_mode: Optional[str] = None
    accessibility_font_size: Optional[str] = None
    high_contrast: Optional[bool] = None
    bio: Optional[str] = None




class AdminAccountCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    username: Optional[str] = Field(None, min_length=3, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)

    @validator("email")
    def normalize_admin_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Invalid email address")
        return cleaned


class AdminRoleUpdate(BaseModel):
    role: str

    @validator("role")
    def validate_role(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if cleaned not in ("user", "admin"):
            raise ValueError("Role must be 'user' or 'admin'")
        return cleaned


class VoiceSettingUpdate(BaseModel):
    language: Optional[str] = None
    preferred_voice_name: Optional[str] = None
    preferred_gender: Optional[str] = None
    rate: Optional[float] = Field(None, ge=0.5, le=2.0)
    pitch: Optional[float] = Field(None, ge=0.5, le=2.0)
    volume: Optional[float] = Field(None, ge=0.0, le=1.0)


class CommunicationHistoryCreate(BaseModel):
    source_module: str = Field(..., min_length=1, max_length=50)
    message_text: str = Field(..., min_length=1, max_length=2000)
    language: str = "en"
    metadata_json: Optional[str] = "{}"


class FavoriteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    message_text: str = Field(..., min_length=1, max_length=2000)
    category: str = "General"
    language: str = "en"


class CustomCardCreate(BaseModel):
    label: str = Field(..., min_length=1, max_length=100)
    spoken_text: str = Field(..., min_length=1, max_length=255)
    category_name: str = "Custom"
    emoji: str = "⭐"
    image_url: Optional[str] = ""


class EmergencyContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    relationship_label: str = "Family"
    phone: str = Field(..., min_length=5, max_length=40)
    email: Optional[str] = ""
    is_primary: bool = False


class LandmarkPoint(BaseModel):
    x: float
    y: float
    z: float = 0.0


class ISLRecognizeRequest(BaseModel):
    hands: List[List[LandmarkPoint]] = Field(..., description="1 or 2 hands, each with 21 MediaPipe landmarks")
    mode: str = "live"  # live or practice
    target_sign: Optional[str] = None


class TextToSignRequest(BaseModel):
    sentence: str = Field(..., min_length=1, max_length=500)


class AIGenerateRequest(BaseModel):
    keywords: Optional[str] = ""
    text: Optional[str] = ""
    task: str = "keywords_to_sentence"  # keywords_to_sentence, grammar, simplify, suggestions, emotion
    emotion: Optional[str] = None
    language: str = "en"
    context: Optional[str] = ""


class AdminCardCreate(BaseModel):
    category_id: int
    label: str = Field(..., min_length=1, max_length=100)
    word_token: str = Field(..., min_length=1, max_length=100)
    sentence_template: Optional[str] = ""
    emoji_or_icon: str = "💬"
    image_url: Optional[str] = ""
    translations_json: Optional[str] = "{}"


class AdminCategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=100)
    icon: str = "MessageSquare"
    color: str = "from-blue-500 to-cyan-500"
    description: Optional[str] = ""
    sort_order: int = 0


class AdminISLResourceCreate(BaseModel):
    word_or_letter: str = Field(..., min_length=1, max_length=100)
    resource_type: str = "word"
    handedness: str = "one-handed"
    instructions: str = Field(..., min_length=3)
    hand_shape_code: str = "open"
    source_name: str = "ISLRTC Official Dictionary"
    source_url: str = "https://islrtc.nic.in/isl-dictionary/"
    is_supported_live: bool = False


class AdminISLResourceUpdate(BaseModel):
    word_or_letter: Optional[str] = Field(None, min_length=1, max_length=100)
    resource_type: Optional[str] = None
    handedness: Optional[str] = None
    instructions: Optional[str] = Field(None, min_length=3)
    hand_shape_code: Optional[str] = None
    source_name: Optional[str] = None
    source_url: Optional[str] = None
    is_supported_live: Optional[bool] = None
