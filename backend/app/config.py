"""Settings read from environment variables (optionally from a .env file).

The .env file is git-ignored; .env.example documents the variables.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# A relative path is resolved from the backend folder, so it works from any cwd.
_db = Path(os.getenv("DATABASE_PATH", "dca_plans.db"))
DATABASE_PATH = str(_db if _db.is_absolute() else BACKEND_DIR / _db)
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

# Built React app (frontend/dist). When it exists, FastAPI serves it at "/",
# so the whole app runs from one server and one URL (used for deployment).
FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", BACKEND_DIR.parent / "frontend" / "dist"))
