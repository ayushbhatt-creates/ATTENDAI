
from datetime import date
from pathlib import Path
import sqlite3

from fastapi import (
    FastAPI,
    HTTPException,
    Query,
    UploadFile,
    File,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.face_service import register_student_faces, recognize_face


# --------------------------------------------------
# APP CONFIGURATION
# --------------------------------------------------

app = FastAPI(title="AttendAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "attendai.db"


# --------------------------------------------------
# DATABASE CONNECTION
# --------------------------------------------------

def get_db_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    with get_db_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                roll_no TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                email TEXT,
                phone TEXT,
                department TEXT,
                semester INTEGER,
                class_id TEXT,
                face_registered INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS attendance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                subject_id TEXT NOT NULL,
                class_id TEXT NOT NULL,
                attendance_date TEXT NOT NULL,
                status TEXT NOT NULL
                    CHECK(status IN ('present', 'absent', 'late')),
                method TEXT NOT NULL DEFAULT 'manual'
                    CHECK(method IN ('manual', 'face')),
                marked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(student_id) REFERENCES students(id),
                UNIQUE(student_id, subject_id, attendance_date)
            )
        """)


initialize_database()


# --------------------------------------------------
# PYDANTIC MODELS
# --------------------------------------------------

class StudentCreate(BaseModel):
    roll_no: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=100)
    email: str = ""
    phone: str = ""
    department: str = ""
    semester: int | None = None
    class_id: str = ""


class StudentUpdate(BaseModel):
    roll_no: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=100)
    email: str = ""
    phone: str = ""
    department: str = ""
    semester: int | None = None
    class_id: str = ""


class AttendanceCreate(BaseModel):
    student_id: int = Field(gt=0)
    subject_id: str = Field(min_length=1, max_length=100)
    class_id: str = Field(min_length=1, max_length=100)
    attendance_date: date
    status: str
    method: str = "manual"


# --------------------------------------------------
# HOME AND HEALTH
# --------------------------------------------------

@app.get("/")
def home():
    return {"message": "AttendAI API is running"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "SQLite",
    }


# --------------------------------------------------
# STUDENT MANAGEMENT
# --------------------------------------------------

@app.get("/students")
def get_students():
    with get_db_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM students ORDER BY id DESC"
        ).fetchall()

        return [dict(row) for row in rows]


@app.post("/students", status_code=201)
def add_student(student: StudentCreate):
    data = student.model_dump()

    data["roll_no"] = data["roll_no"].strip()
    data["name"] = data["name"].strip()

    if not data["roll_no"] or not data["name"]:
        raise HTTPException(
            status_code=422,
            detail="Roll number and name are required.",
        )

    try:
        with get_db_connection() as connection:

            cursor = connection.execute("""
                INSERT INTO students
                (
                    roll_no, name, email, phone,
                    department, semester, class_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                data["roll_no"],
                data["name"],
                data["email"],
                data["phone"],
                data["department"],
                data["semester"],
                data["class_id"],
            ))

            row = connection.execute(
                "SELECT * FROM students WHERE id = ?",
                (cursor.lastrowid,),
            ).fetchone()

            return dict(row)

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="A student with this roll number already exists.",
        )


@app.put("/students/{student_id}")
def update_student(student_id: int, student: StudentUpdate):
    data = student.model_dump()

    data["roll_no"] = data["roll_no"].strip()
    data["name"] = data["name"].strip()

    if not data["roll_no"] or not data["name"]:
        raise HTTPException(
            status_code=422,
            detail="Roll number and name are required.",
        )

    try:
        with get_db_connection() as connection:

            existing = connection.execute(
                "SELECT id FROM students WHERE id = ?",
                (student_id,),
            ).fetchone()

            if not existing:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found.",
                )

            connection.execute("""
                UPDATE students
                SET roll_no = ?,
                    name = ?,
                    email = ?,
                    phone = ?,
                    department = ?,
                    semester = ?,
                    class_id = ?
                WHERE id = ?
            """, (
                data["roll_no"],
                data["name"],
                data["email"],
                data["phone"],
                data["department"],
                data["semester"],
                data["class_id"],
                student_id,
            ))

            updated = connection.execute(
                "SELECT * FROM students WHERE id = ?",
                (student_id,),
            ).fetchone()

            return dict(updated)

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Another student already uses this roll number.",
        )


@app.delete("/students/{student_id}")
def delete_student(student_id: int):
    with get_db_connection() as connection:

        existing = connection.execute(
            "SELECT id FROM students WHERE id = ?",
            (student_id,),
        ).fetchone()

        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Student not found.",
            )

        attendance = connection.execute(
            "SELECT COUNT(*) FROM attendance WHERE student_id = ?",
            (student_id,),
        ).fetchone()[0]

        if attendance > 0:
            raise HTTPException(
                status_code=409,
                detail=(
                    "This student has attendance records. "
                    "Delete is blocked to preserve attendance history."
                ),
            )

        connection.execute(
            "DELETE FROM students WHERE id = ?",
            (student_id,),
        )

        return {
            "message": "Student deleted successfully."
        }


# --------------------------------------------------
# FACE REGISTRATION
# --------------------------------------------------

@app.post("/students/{student_id}/register-face")
async def register_face(
    student_id: int,
    files: list[UploadFile] = File(...),
):
    with get_db_connection() as connection:

        student = connection.execute(
            "SELECT id FROM students WHERE id = ?",
            (student_id,),
        ).fetchone()

        if not student:
            raise HTTPException(
                status_code=404,
                detail="Student not found.",
            )

    if not 1 <= len(files) <= 10:
        raise HTTPException(
            status_code=422,
            detail="Upload between 1 and 10 face images.",
        )

    image_bytes_list = []

    for file in files:

        if (
            not file.content_type
            or not file.content_type.startswith("image/")
        ):
            raise HTTPException(
                status_code=422,
                detail="Only image files are allowed.",
            )

        content = await file.read()

        if not content or len(content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=422,
                detail="Each image must be between 1 byte and 5 MB.",
            )

        image_bytes_list.append(content)

    try:
        result = register_student_faces(
            student_id,
            image_bytes_list,
        )

        with get_db_connection() as connection:
            connection.execute(
                """
                UPDATE students
                SET face_registered = 1
                WHERE id = ?
                """,
                (student_id,),
            )

        return {
            "message": "Face registration successful.",
            **result,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# --------------------------------------------------
# LIVE FACE RECOGNITION
# --------------------------------------------------

@app.post("/recognize-face")
async def recognize_face_endpoint(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=422, detail="Upload an image file.")

    image_bytes = await file.read()
    if not image_bytes or len(image_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=422,
            detail="Image must be between 1 byte and 5 MB.",
        )

    try:
        result = recognize_face(image_bytes)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error))

    if not result.get("matched"):
        return result

    with get_db_connection() as connection:
        student = connection.execute(
            """
            SELECT id, roll_no, name, class_id, face_registered
            FROM students
            WHERE id = ?
            """,
            (result["student_id"],),
        ).fetchone()

    if not student or not student["face_registered"]:
        return {"matched": False, "reason": "student_not_registered"}

    return {
        **result,
        "student": dict(student),
    }


# --------------------------------------------------
# ATTENDANCE MANAGEMENT
# --------------------------------------------------

@app.post("/attendance", status_code=201)
def mark_attendance(record: AttendanceCreate):
    data = record.model_dump()

    data["subject_id"] = data["subject_id"].strip()
    data["class_id"] = data["class_id"].strip()
    data["attendance_date"] = data["attendance_date"].isoformat()
    data["status"] = data["status"].lower().strip()
    data["method"] = data["method"].lower().strip()

    if data["status"] not in ("present", "absent", "late"):
        raise HTTPException(
            status_code=422,
            detail="Status must be present, absent, or late.",
        )

    if data["method"] not in ("manual", "face"):
        raise HTTPException(
            status_code=422,
            detail="Method must be manual or face.",
        )

    with get_db_connection() as connection:

        student = connection.execute(
            "SELECT id FROM students WHERE id = ?",
            (data["student_id"],),
        ).fetchone()

        if not student:
            raise HTTPException(
                status_code=404,
                detail="Student not found.",
            )

        try:
            cursor = connection.execute("""
                INSERT INTO attendance
                (
                    student_id, subject_id, class_id,
                    attendance_date, status, method
                )
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                data["student_id"],
                data["subject_id"],
                data["class_id"],
                data["attendance_date"],
                data["status"],
                data["method"],
            ))

        except sqlite3.IntegrityError as error:

            message = str(error)

            if "UNIQUE constraint failed" in message:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        "Attendance already exists for this student, "
                        "subject, and date."
                    ),
                )

            raise HTTPException(
                status_code=400,
                detail="Could not save attendance record.",
            )

        row = connection.execute("""
            SELECT a.*, s.name AS student_name, s.roll_no
            FROM attendance a
            JOIN students s ON s.id = a.student_id
            WHERE a.id = ?
        """, (cursor.lastrowid,)).fetchone()

        return dict(row)


@app.get("/attendance")
def get_attendance(
    attendance_date: date | None = Query(default=None),
    subject_id: str | None = Query(default=None),
    class_id: str | None = Query(default=None),
):
    query = """
        SELECT a.*, s.name AS student_name, s.roll_no
        FROM attendance a
        JOIN students s ON s.id = a.student_id
        WHERE 1 = 1
    """

    params = []

    if attendance_date:
        query += " AND a.attendance_date = ?"
        params.append(attendance_date.isoformat())

    if subject_id:
        query += " AND a.subject_id = ?"
        params.append(subject_id)

    if class_id:
        query += " AND a.class_id = ?"
        params.append(class_id)

    query += " ORDER BY a.attendance_date DESC, s.name ASC"

    with get_db_connection() as connection:
        rows = connection.execute(
            query,
            params,
        ).fetchall()

        return [dict(row) for row in rows]


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

@app.get("/dashboard/stats")
def dashboard_stats():
    today = date.today().isoformat()

    with get_db_connection() as connection:

        total_students = connection.execute(
            "SELECT COUNT(*) FROM students"
        ).fetchone()[0]

        registered_faces = connection.execute(
            "SELECT COUNT(*) FROM students WHERE face_registered = 1"
        ).fetchone()[0]

        today_counts = connection.execute("""
            SELECT
                COUNT(*) AS total_marked,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) AS late
            FROM attendance
            WHERE attendance_date = ?
        """, (today,)).fetchone()

        overall = connection.execute("""
            SELECT
                COUNT(*) AS total_records,
                SUM(
                    CASE WHEN status IN ('present', 'late')
                    THEN 1 ELSE 0 END
                ) AS attended
            FROM attendance
        """).fetchone()

        total_records = overall["total_records"] or 0
        attended = overall["attended"] or 0

        avg_attendance = (
            round(attended * 100 / total_records, 1)
            if total_records else 0
        )

        return {
            "totalStudents": total_students,
            "registeredFaces": registered_faces,
            "presentToday": today_counts["present"] or 0,
            "absentToday": today_counts["absent"] or 0,
            "lateToday": today_counts["late"] or 0,
            "attendanceRecordsToday": today_counts["total_marked"] or 0,
            "totalAttendanceRecords": total_records,
            "avgAttendance": avg_attendance,
        }
