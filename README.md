# SpeakEase AI

**AI-Powered Indian Sign Language (ISL) and Multimodal Communication Assistant for Non-Verbal People**

SpeakEase AI is a complete, accessible, full-stack web application built with **React.js, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, MediaPipe Hands, Python FastAPI, SQLAlchemy ORM, and SQLite**.

---

## Project Structure

```text
speakease-ai/
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI app, CORS, static uploads, DB auto-creation
│   │   ├── config.py            # Environment, JWT, FIRST_ADMIN_*, and SQLite configuration
│   │   ├── database.py          # SQLAlchemy engine & session
│   │   ├── models.py            # 11 SQLAlchemy ORM tables
│   │   ├── schemas.py           # Pydantic validation schemas
│   │   ├── auth.py              # PBKDF2-SHA256 password hashing & JWT tokens
│   │   ├── seed.py              # Env-based first admin bootstrap, 10 categories, cards, ISL resources
│   │   ├── routers/
│   │   │   ├── auth.py          # Register (user role only), login (email/username), profile, /me
│   │   │   ├── communication.py # Categories, cards, custom cards, image upload, favorites, history
│   │   │   ├── isl.py           # Live ISL recognition, vocabulary, resources, text-to-sign
│   │   │   ├── ai.py            # AI sentence assistant & 6-language support
│   │   │   ├── voice.py         # Persistent voice settings
│   │   │   ├── emergency.py     # Emergency SOS presets, contacts, local logging
│   │   │   └── admin.py         # Admin stats, user management, cards, ISL resources, vocabulary
│   │   └── services/
│   │       ├── isl_classifier.py # MediaPipe 21/42-landmark ISL gesture classifier (16 static signs)
│   │       ├── ai_assistant.py   # Gemini/OpenAI API integration + transparent rule-based fallback
│   │       └── translations.py   # English, Kannada, Hindi, Tamil, Telugu, Malayalam
│   └── tests/
│       └── test_isl_and_ai.py
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── services/api.js
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ThemeContext.jsx
        │   ├── LanguageContext.jsx
        │   └── VoiceContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   └── ThreeD/
        │       ├── HeroScene.jsx
        │       └── SignAvatar3D.jsx
        └── pages/
            ├── LandingPage.jsx
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── DashboardPage.jsx
            ├── ISLRecognitionPage.jsx
            ├── TextToSignPage.jsx
            ├── VoiceAssistantPage.jsx
            ├── PictureBoardPage.jsx
            ├── AIAssistantPage.jsx
            ├── EmotionsPage.jsx
            ├── EmergencyPage.jsx
            ├── HistoryFavoritesPage.jsx
            ├── ProfileSettingsPage.jsx
            └── AdminDashboardPage.jsx
```

---

## Database Schema (SQLite + SQLAlchemy ORM)

Tables are automatically created and seeded on backend startup:
1. `Users`
2. `UserProfiles`
3. `CommunicationCards`
4. `Categories`
5. `CommunicationHistory`
6. `FavoriteMessages`
7. `CustomCards`
8. `VoiceSettings`
9. `SignLanguageResources`
10. `SignRecognitionHistory`
11. `EmergencyContacts`

---

## Installation & Local Execution

### 1. Backend Setup (FastAPI + SQLite)
```powershell
cd speakease-ai\backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app --port 8000
```
- API Docs (Swagger UI): `http://localhost:8000/docs`
- Optional AI API keys: set `GEMINI_API_KEY` or `OPENAI_API_KEY` before starting `uvicorn`. When unset, SpeakEase AI uses its transparent local rule-based fallback (`mode: "rule_based_fallback"`).

### 2. Frontend Setup (React + Vite + Tailwind + Three.js)
```powershell
cd speakease-ai\frontend
npm install
npm run dev
```
- Open `http://localhost:5173` in Chrome or Edge (recommended for Web Speech API & webcam access on `localhost`).

## Hosted deployment (Vercel + Render + Supabase)

The repository root is the GitHub repository. In Vercel, import it and set **Root Directory** to `frontend`; `frontend/vercel.json` builds `dist` and sends client-side routes back to `index.html`. In Render, create a Blueprint from the repository and select `backend/render.yaml`, or create a Python web service with root `backend`, build command `pip install -r requirements.txt`, and start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

Create a Supabase PostgreSQL project and use its connection URI as Render's `DATABASE_URL` (prefer the direct/session pooler URI, and include SSL mode as required by Supabase). `backend/app/config.py` normalizes postgres URI schemes to psycopg. The SQLAlchemy models create their tables on service startup. Existing local accounts are not copied automatically: use the safe migration workflow below before routing users to production.

Set these production environment variables in Render:

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `DATABASE_URL` | Supabase PostgreSQL connection URI (secret) |
| `SECRET_KEY` | Render generated secret, or a unique random value at least 32 characters |
| `CORS_ORIGINS` | Exact Vercel origin, e.g. `https://speakease-ai.vercel.app` (no path) |
| `FIRST_ADMIN_EMAIL` | Email for the initial admin, only needed for first bootstrap |
| `FIRST_ADMIN_PASSWORD` | Strong unique password, only needed for first bootstrap |
| `FIRST_ADMIN_FULL_NAME` | Initial administrator display name |
| `FIRST_ADMIN_USERNAME` | Optional username |
| `GEMINI_API_KEY`, `OPENAI_API_KEY` | Optional server-side AI keys; never put these in Vercel variables |

Set Vercel's `VITE_API_URL` to the Render service origin, for example `https://speakease-ai-api.onrender.com`, without a trailing slash. This value is public and is compiled into the frontend; do not put secrets in `VITE_*` variables. Redeploy the Vercel frontend after setting it. Render's free service plan may sleep when idle; choose an always-on plan if strict 24/7 availability is required.

### Preserve existing SQLite data

Keep `backend/data/speakease.db` as the untouched local database and make a separate backup before migration. Once the Supabase project exists, use a secure local terminal with both database URLs set; never commit a dump or place credentials in chat. Install requirements, then run:

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
$env:SOURCE_DATABASE_URL = "sqlite:///C:/full/path/to/backend/data/speakease.db"
$env:TARGET_DATABASE_URL = "postgresql://postgres:<password>@<supabase-host>:5432/postgres?sslmode=require"
.\venv\Scripts\python.exe scripts/migrate_sqlite_to_postgres.py
```

The script creates target tables and copies all mapped model rows in dependency order, preserving IDs and password hashes. It refuses to write if any target table already has rows. Verify record counts and sign-in on a private staging deployment before changing the production `DATABASE_URL`. Uploaded images are currently stored on the service filesystem; Render filesystem contents are not durable by default. To retain uploaded custom-card images across deploys/restarts, configure a Render persistent disk mounted at `/opt/render/project/src/backend/data/uploads` (paid service) or move image storage to an object storage provider before launch.

### GitHub and automatic deployments

Create a private or public GitHub repository, then from this project root run `git init`, `git add .`, `git commit -m "Prepare SpeakEase AI deployment"`, add your GitHub remote, and push the default branch. `.gitignore` excludes local databases, uploads, virtual environments, dependencies, and `.env` files. Connect the same repository to Vercel (root `frontend`) and Render (Blueprint); both can deploy approved pushes automatically. Do not commit `.env` files.

### Local/prod API configuration

Local frontend leaves `VITE_API_URL` unset and uses Vite's proxy to `http://127.0.0.1:8000`; local SQLite remains the default. Production sets `VITE_API_URL` to the Render URL, while Render gets Supabase's `DATABASE_URL`. Example templates are in `frontend/.env.example` and `backend/.env.example`.

### 3. Authentication & First Admin Bootstrap (No Hardcoded Credentials)
Public registration (`/register`) always assigns the `user` role and never allows selecting `admin`. There are no hardcoded admin or demo passwords in the codebase.

To bootstrap the first **Admin** account on startup, set environment variables in the same terminal session before starting `uvicorn`:

**Windows PowerShell:**
```powershell
$env:FIRST_ADMIN_EMAIL = "you@yourdomain.com"
$env:FIRST_ADMIN_PASSWORD = "ChooseAStrongPassword123!"
$env:FIRST_ADMIN_FULL_NAME = "Site Admin"
# Optional: $env:FIRST_ADMIN_USERNAME = "admin"
# Production only: set a unique random secret (32+ characters) and APP_ENV=production
$env:SECRET_KEY = "replace-with-a-long-random-secret-of-at-least-32-characters"
$env:APP_ENV = "production"
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app --port 8000
```

**macOS / Linux:**
```bash
export FIRST_ADMIN_EMAIL="you@yourdomain.com"
export FIRST_ADMIN_PASSWORD="ChooseAStrongPassword123!"
export FIRST_ADMIN_FULL_NAME="Site Admin"
# Production only: set a unique random secret (32+ characters) and APP_ENV=production
export SECRET_KEY="replace-with-a-long-random-secret-of-at-least-32-characters"
export APP_ENV="production"
uvicorn app.main:app --reload --reload-dir app --port 8000
```

### 4. Key Auth & Admin Endpoints
- `POST /api/auth/register` — Public registration (always `role="user"`, unique email check, PBKDF2-SHA256 hashing)
- `POST /api/auth/login` — Email or username + password login returning JWT bearer token
- `GET /api/auth/me` — Current authenticated user & profile (reads live DB role & `is_active` status)
- `PUT /api/auth/profile` — Update user profile (excludes `role`)
- `GET /api/admin/stats` — System stats (users, active/inactive, admins, sessions, supported vocabulary)
- `GET /api/admin/vocabulary` — Supported live ISL vocabulary
- `GET /api/admin/users?search=` — List and search users by name, username, or email
- `GET /api/admin/users/{user_id}` — View user account details and counts
- `PATCH /api/admin/users/{user_id}/toggle-active` — Activate or deactivate a user account (cannot disable the current or last active administrator)
- `PATCH /api/admin/users/{user_id}/role` — Promote/revoke administrator role (cannot change own role or revoke the last active administrator)
- `DELETE /api/admin/users/{user_id}` — Delete a user account (self/admin protected)
- `POST /api/admin/isl-resources` — Add an ISL learning resource
- `PUT /api/admin/isl-resources/{resource_id}` — Edit an ISL learning resource
- `DELETE /api/admin/isl-resources/{resource_id}` — Delete an ISL learning resource
- `POST /api/admin/categories` — Add a communication category
- `POST /api/admin/cards` / `DELETE /api/admin/cards/{card_id}` — Manage communication cards

Every `/api/admin/*` endpoint requires a bearer token and verifies the account's current role from the database. Admin accounts can use all normal user routes; the UI provides Open User Features and Back to Admin Dashboard navigation. Public registration and profile updates cannot set roles. For production, configure `SECRET_KEY` (at least 32 characters), `APP_ENV=production`, and `CORS_ORIGINS` with the exact trusted frontend origins.

---

## Verified Indian Sign Language (ISL) Attribution & Scope
- **ISLRTC Official Portal & ISL Dictionary:** https://islrtc.nic.in/isl-dictionary/
- **ISLRTC Online Basic ISL Course:** https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/
- **AI4Bharat INCLUDE Dataset (IIT Madras):** https://zenodo.org/records/4010759
- **Model Scope:** Live webcam recognition uses MediaPipe 21-point hand landmarks and explicitly supports **16 static ISL gestures and letters** (`Hello / Namaste`, `Help`, `Thank You`, `Yes`, `No`, `Water`, `Stop`, `I / Me`, `Good`, `Call`, `C`, `L`, `O`, `U`, `V`, `W`). Sign-to-Sentence Recognition collects stabilized static signs in sequence with editable raw output and `VoiceContext` text-to-speech controls. Continuous dynamic ISL sentences require temporal sequence models trained on video datasets such as INCLUDE.
