from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "Users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)  # "user" or "admin"
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    voice_settings = relationship("VoiceSetting", back_populates="user", uselist=False, cascade="all, delete-orphan")
    history = relationship("CommunicationHistory", back_populates="user", cascade="all, delete-orphan")
    favorites = relationship("FavoriteMessage", back_populates="user", cascade="all, delete-orphan")
    custom_cards = relationship("CustomCard", back_populates="user", cascade="all, delete-orphan")
    sign_history = relationship("SignRecognitionHistory", back_populates="user", cascade="all, delete-orphan")
    emergency_contacts = relationship("EmergencyContact", back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "UserProfiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name = Column(String(150), default="")
    preferred_language = Column(String(10), default="en")  # en, kn, hi, ta, te, ml
    communication_mode = Column(String(50), default="multimodal")  # isl, picture, voice, text, multimodal
    accessibility_font_size = Column(String(10), default="md")  # sm, md, lg, xl
    high_contrast = Column(Boolean, default=False)
    bio = Column(Text, default="")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")


class Category(Base):
    __tablename__ = "Categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(100), unique=True, nullable=False)
    icon = Column(String(50), default="MessageSquare")
    color = Column(String(50), default="from-blue-500 to-cyan-500")
    description = Column(Text, default="")
    sort_order = Column(Integer, default=0)

    cards = relationship("CommunicationCard", back_populates="category", cascade="all, delete-orphan")


class CommunicationCard(Base):
    __tablename__ = "CommunicationCards"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("Categories.id", ondelete="CASCADE"), nullable=False)
    label = Column(String(100), nullable=False)
    word_token = Column(String(100), nullable=False)
    sentence_template = Column(String(255), default="")
    emoji_or_icon = Column(String(50), default="💬")
    image_url = Column(String(500), default="")
    translations_json = Column(Text, default="{}")  # JSON map for kn, hi, ta, te, ml
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    category = relationship("Category", back_populates="cards")


class CommunicationHistory(Base):
    __tablename__ = "CommunicationHistory"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False)
    source_module = Column(String(50), nullable=False)  # picture_board, voice, ai_assistant, emotion, emergency, isl
    message_text = Column(Text, nullable=False)
    language = Column(String(10), default="en")
    metadata_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="history")


class FavoriteMessage(Base):
    __tablename__ = "FavoriteMessages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(120), nullable=False)
    message_text = Column(Text, nullable=False)
    category = Column(String(80), default="General")
    language = Column(String(10), default="en")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="favorites")


class CustomCard(Base):
    __tablename__ = "CustomCards"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False)
    label = Column(String(100), nullable=False)
    spoken_text = Column(String(255), nullable=False)
    category_name = Column(String(100), default="Custom")
    emoji = Column(String(20), default="⭐")
    image_url = Column(String(500), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="custom_cards")


class VoiceSetting(Base):
    __tablename__ = "VoiceSettings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), unique=True, nullable=False)
    language = Column(String(20), default="en-IN")
    preferred_voice_name = Column(String(200), default="")
    preferred_gender = Column(String(20), default="any")  # any, female, male
    rate = Column(Float, default=1.0)
    pitch = Column(Float, default=1.0)
    volume = Column(Float, default=1.0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="voice_settings")


class SignLanguageResource(Base):
    __tablename__ = "SignLanguageResources"

    id = Column(Integer, primary_key=True, index=True)
    word_or_letter = Column(String(100), index=True, nullable=False)
    resource_type = Column(String(30), default="word")  # alphabet, word, phrase
    handedness = Column(String(30), default="one-handed")  # one-handed, two-handed
    instructions = Column(Text, nullable=False)
    hand_shape_code = Column(String(50), default="open")
    source_name = Column(String(150), default="ISLRTC Official Dictionary")
    source_url = Column(String(500), default="https://islrtc.nic.in/isl-dictionary/")
    is_supported_live = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class SignRecognitionHistory(Base):
    __tablename__ = "SignRecognitionHistory"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False)
    recognized_sign = Column(String(100), nullable=False)
    confidence = Column(Float, nullable=True)  # Only populated when model supports confidence
    mode = Column(String(30), default="live")  # live, practice
    target_sign = Column(String(100), default="")
    practice_result = Column(String(50), default="")  # correct, try_again, not_recognized
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="sign_history")


class EmergencyContact(Base):
    __tablename__ = "EmergencyContacts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False)
    relationship_label = Column(String(80), default="Family")
    phone = Column(String(40), nullable=False)
    email = Column(String(150), default="")
    is_primary = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="emergency_contacts")
