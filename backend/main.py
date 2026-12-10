
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.detection import router as detection_router

from database import check_database
from routes.attendance import router as attendance_router

app = FastAPI(
    title="Smart Attendance API",
    description="AI Smart Attendance Management System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
