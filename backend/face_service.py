import json
import uuid
from pathlib import Path

import cv2
import numpy as np


BASE_DIR = Path(__file__).resolve().parent
FACE_DATA_DIR = BASE_DIR / "face_data"
MODEL_PATH = BASE_DIR / "face_model.yml"
LABELS_PATH = BASE_DIR / "face_labels.json"

IMAGE_SIZE = (200, 200)
MAX_IMAGES_PER_REGISTRATION = 10

# LBPH returns a distance: lower values generally mean a closer match.
# This is a starting threshold, not a guarantee of identity.
LBPH_CONFIDENCE_THRESHOLD = 65.0


def get_detector():
    cascade_path = (
        BASE_DIR / "models" / "haarcascade_frontalface_default.xml"
    )
    detector = cv2.CascadeClassifier(str(cascade_path))

    if detector.empty():
        raise RuntimeError(
            f"Could not load face detection model: {cascade_path}"
        )

    return detector


def _decode_image(image_bytes: bytes):
    image_array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise ValueError("Invalid image file.")

    return image


def extract_face(image_bytes: bytes):
    image = _decode_image(image_bytes)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    faces = get_detector().detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(80, 80),
    )

    if len(faces) == 0:
        raise ValueError("No face detected. Please try again.")

    x, y, w, h = max(faces, key=lambda face: face[2] * face[3])
    return cv2.resize(gray[y:y + h, x:x + w], IMAGE_SIZE)


def train_recognizer():
    images = []
    labels = []
    FACE_DATA_DIR.mkdir(parents=True, exist_ok=True)

    for student_folder in FACE_DATA_DIR.iterdir():
        if not student_folder.is_dir():
            continue

        try:
            student_id = int(student_folder.name)
        except ValueError:
            continue

        for image_path in student_folder.glob("*.jpg"):
            image = cv2.imread(str(image_path), cv2.IMREAD_GRAYSCALE)
            if image is None:
                continue

            images.append(cv2.resize(image, IMAGE_SIZE))
            labels.append(student_id)

    if not images:
        raise ValueError("No registered face images found.")

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.train(images, np.array(labels, dtype=np.int32))

    temporary_model = MODEL_PATH.with_suffix(".tmp.yml")
    recognizer.save(str(temporary_model))
    temporary_model.replace(MODEL_PATH)

    registered_ids = sorted(set(labels))
    LABELS_PATH.write_text(
        json.dumps(registered_ids, indent=2),
        encoding="utf-8",
    )

    return len(registered_ids)


def register_student_faces(student_id: int, image_bytes_list: list[bytes]):
    if not image_bytes_list:
        raise ValueError("Please provide at least one face image.")

    if len(image_bytes_list) > MAX_IMAGES_PER_REGISTRATION:
        raise ValueError(
            f"Maximum {MAX_IMAGES_PER_REGISTRATION} images allowed."
        )

    extracted_faces = [extract_face(data) for data in image_bytes_list]

    student_folder = FACE_DATA_DIR / str(student_id)
    student_folder.mkdir(parents=True, exist_ok=True)

    saved_paths = []
    try:
        for face in extracted_faces:
            image_path = student_folder / f"{uuid.uuid4().hex}.jpg"
            if not cv2.imwrite(str(image_path), face):
                raise RuntimeError("Could not save face image.")
            saved_paths.append(image_path)

        registered_students = train_recognizer()
    except Exception:
        # Do not leave a partial registration behind if training fails.
        for image_path in saved_paths:
            image_path.unlink(missing_ok=True)
        raise

    return {
        "student_id": student_id,
        "images_saved": len(saved_paths),
        "registered_students": registered_students,
    }


def recognize_face(image_bytes: bytes):
    """Return one registered student match, or an unknown result.

    Exactly one face must be visible. This endpoint identifies a face only;
    the API/UI decides whether to stage and save attendance.
    """
    if not MODEL_PATH.is_file() or not LABELS_PATH.is_file():
        raise ValueError("No trained face model found. Register a student first.")

    image = _decode_image(image_bytes)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    faces = get_detector().detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(80, 80),
    )

    if len(faces) == 0:
        raise ValueError("No face detected. Center your face and try again.")

    if len(faces) > 1:
        raise ValueError("More than one face detected. Show only one person.")

    x, y, w, h = faces[0]
    face = cv2.resize(gray[y:y + h, x:x + w], IMAGE_SIZE)

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.read(str(MODEL_PATH))
    predicted_id, confidence = recognizer.predict(face)

    registered_ids = json.loads(LABELS_PATH.read_text(encoding="utf-8"))
    if int(predicted_id) not in {int(value) for value in registered_ids}:
        return {"matched": False, "reason": "unknown_face"}

    if float(confidence) > LBPH_CONFIDENCE_THRESHOLD:
        return {
            "matched": False,
            "reason": "low_confidence",
            "confidence": round(float(confidence), 2),
        }

    return {
        "matched": True,
        "student_id": int(predicted_id),
        "confidence": round(float(confidence), 2),
    }
