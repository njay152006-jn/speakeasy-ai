import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import UPLOAD_DIR
from .database import Base, SessionLocal, engine
from .routers import admin, ai, auth, communication, emergency, isl, voice
from .seed import seed_database

app = FastAPI(
    title="SpeakEase AI API",
    description="AI-Powered Indian Sign Language and Multimodal Communication Assistant",
    version="1.0.0",
)

_cors_origins = [origin.strip() for origin in os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",") if origin.strip()]
if os.getenv("APP_ENV", "development").strip().lower() == "production" and not _cors_origins:
    raise RuntimeError("Production requires CORS_ORIGINS to contain the trusted frontend origin")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "SpeakEase AI Backend"}


app.include_router(auth.router)
app.include_router(communication.router)
app.include_router(isl.router)
app.include_router(ai.router)
app.include_router(voice.router)
app.include_router(emergency.router)
app.include_router(admin.router)
