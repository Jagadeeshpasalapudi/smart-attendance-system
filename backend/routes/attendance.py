
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from datetime import datetime, timezone, timedelta
from typing import Optional
from database import attendance_collection, students_collection
from pymongo import DESCENDING
import math
import re

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])


class AttendanceCreate(BaseModel):
    detected_count: int = Field(ge=0)
    session_name: str = Field(
        default="Classroom Session",
        min_length=1,
        max_length=100
    )
    notes: Optional[str] = Field(
        default=None,
        max_length=500
    )


def serialize_record(record):
    record["_id"] = str(record["_id"])

    captured_at = record.get("captured_at")

    if isinstance(captured_at, datetime):
        record["captured_at"] = captured_at.isoformat()

    return record


@router.post("/")
def create_attendance(data: AttendanceCreate):
    try:
        record = {
            "detected_count": data.detected_count,
            "session_name": data.session_name,
            "notes": data.notes,
            "captured_at": datetime.now(timezone.utc),
            "source": "manual"
        }

        result = attendance_collection.insert_one(record)

        return {
            "success": True,
            "message": "Attendance saved successfully",
            "attendance_id": str(result.inserted_id),
            "detected_count": data.detected_count
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.get("/")
def get_attendance(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100)
):
    try:
        query = {}

        # Start date filter
        if start_date:
            try:
                start = datetime.strptime(
                    start_date,
                    "%Y-%m-%d"
                ).replace(tzinfo=timezone.utc)

                query.setdefault("captured_at", {})
                query["captured_at"]["$gte"] = start

            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid start_date. Use YYYY-MM-DD."
                )

        # End date filter (include the entire selected day)
        if end_date:
            try:
                end = datetime.strptime(
                    end_date,
                    "%Y-%m-%d"
                ).replace(tzinfo=timezone.utc)

                end = end + timedelta(days=1)

                query.setdefault("captured_at", {})
                query["captured_at"]["$lt"] = end

            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid end_date. Use YYYY-MM-DD."
                )

        # Session name search
        if search and search.strip():
            query["session_name"] = {
                "$regex": re.escape(search.strip()),
                "$options": "i"
            }

        # Total matching records before pagination
        total_records = attendance_collection.count_documents(query)

        total_pages = math.ceil(total_records / limit) if total_records else 0

        # Pagination
        skip = (page - 1) * limit

        records = list(
            attendance_collection.find(query)
            .sort("captured_at", DESCENDING)
            .skip(skip)
            .limit(limit)
        )

        records = [
            serialize_record(record)
            for record in records
        ]

        return {
            "success": True,
            "total": total_records,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
            "records": records
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.get("/stats")
def get_attendance_stats():
    try:
        now = datetime.now(timezone.utc)

        start_of_day = now.replace(
            hour=0,
            minute=0,
            second=0,
            microsecond=0
        )

        today_records = list(
            attendance_collection.find({
                "captured_at": {
                    "$gte": start_of_day
                }
            })
        )

        today_count = sum(
            item.get("detected_count", 0)
            for item in today_records
        )

        total_sessions = attendance_collection.count_documents({})
        total_students = students_collection.count_documents({})

        return {
            "success": True,
            "total_students": total_students,
            "present_today": today_count,
            "sessions_today": len(today_records),
            "total_sessions": total_sessions
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
