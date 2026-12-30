import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR / 'speakease.db'}")
# Supabase may provide a libpq-style URI; SQLAlchemy needs the psycopg driver.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgres://"):]
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgresql://"):]
_configured_secret = os.getenv("SECRET_KEY", "")
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
if APP_ENV == "production" and (len(_configured_secret) < 32 or _configured_secret == "speakease-ai-dev-secret-key-change-in-production"):
    raise RuntimeError("Production requires a unique SECRET_KEY of at least 32 characters")
SECRET_KEY = _configured_secret or "speakease-ai-dev-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Secure environment-based bootstrap for the first Admin account (never hardcoded)
FIRST_ADMIN_EMAIL = os.getenv("FIRST_ADMIN_EMAIL", "").strip().lower()
FIRST_ADMIN_USERNAME = os.getenv("FIRST_ADMIN_USERNAME", "").strip()
FIRST_ADMIN_PASSWORD = os.getenv("FIRST_ADMIN_PASSWORD", "")
FIRST_ADMIN_FULL_NAME = os.getenv("FIRST_ADMIN_FULL_NAME", "SpeakEase Administrator").strip()

# Optional AI API keys (if not provided, transparent rule-based fallback is used)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
