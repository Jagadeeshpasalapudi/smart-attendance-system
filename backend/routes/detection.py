
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from datetime import datetime, timezone

from ai_detector import detect_people
from database import attendance_collection

router = APIRouter(
    prefix="/api/detection",
    tags=["AI Detection"]
)

@router.post("/count")
async def count_people(
    file: UploadFile = File(...),
    session_name: str = Form("Classroom Session")
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image"
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image")

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image must be under 10 MB")

    try:
        result = detect_people(image_bytes)

        record = {
            "detected_count": result["detected_count"],
            "session_name": session_name,
            "notes": "AI person detection",
            "captured_at": datetime.now(timezone.utc),
            "source": "YOLO AI"
        }

        saved = attendance_collection.insert_one(record)

        return {
            "success": True,
            "message": "AI detection completed",
            "attendance_id": str(saved.inserted_id),
            "detected_count": result["detected_count"],
            "detections": result["detections"]
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
