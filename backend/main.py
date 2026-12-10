
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import check_database
from routes.attendance import router as attendance_router
from routes.detection import router as detection_router


app = FastAPI(
    title="Smart Attendance API",
    description="AI Smart Attendance Management System",
    version="1.0.0"
)

# Frontend URLs allowed to access this backend
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Add your Vercel URL in Render environment variables
vercel_url = os.getenv("FRONTEND_URL")

if vercel_url:
    allowed_origins.append(vercel_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
app.include_router(attendance_router)
app.include_router(detection_router)


@app.get("/")
def home():
    return {
        "message": "Smart Attendance Backend is running",
        "status": "online"
    }


@app.get("/api/health")
def health():
    try:
        check_database()
        return {
            "backend": "online",
            "database": "connected"
        }
    except Exception:
        return {
            "backend": "online",
            "database": "disconnected"
        }
