
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "smart_attendance")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI is missing from .env")

client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=10000
)

db = client[DATABASE_NAME]

users_collection = db["users"]
students_collection = db["students"]
attendance_collection = db["attendance"]
settings_collection = db["settings"]

# Database indexes
attendance_collection.create_index("captured_at")
attendance_collection.create_index("session_name")

def check_database():
    client.admin.command("ping")
    return True
