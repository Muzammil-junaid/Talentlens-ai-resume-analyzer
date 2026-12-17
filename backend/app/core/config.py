"""Application configuration and security validation constants."""

from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "TalentLens API"
    max_file_size_bytes: int = 5 * 1024 * 1024  # 5 MB
    min_extracted_chars: int = 60
    min_jd_words: int = 60
    min_jd_chars: int = 60
    max_jd_chars: int = 30_000
    allowed_extensions: tuple[str, ...] = ("pdf", "docx", "txt", "jpg", "jpeg", "png")
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5173"]


settings = Settings()


class ValidationError(Exception):
    """Raised when uploaded file or job description fails validation."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def sanitize_filename(raw_name: str | None) -> str:
    base = Path(raw_name or "resume.txt").name
    cleaned = "".join("_" if ch in '<>:"/\\|?*\x00' or ord(ch) < 32 else ch for ch in base)
    return cleaned[:120] or "resume.txt"


def detect_extension(filename: str) -> str:
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext not in settings.allowed_extensions:
        raise ValidationError(
            f'Unsupported file format ".{ext or "unknown"}". Please upload a PDF, DOCX, TXT, JPG, or PNG file.'
        )
    return ext


def validate_magic_bytes(data: bytes, extension: str) -> None:
    if not data:
        raise ValidationError("The uploaded file is empty (0 bytes).")
    if len(data) > settings.max_file_size_bytes:
        raise ValidationError("File exceeds the 5 MB upload limit.")

    if extension == "pdf":
        if not data.startswith(b"%PDF-"):
            raise ValidationError("Invalid PDF signature. File is corrupted or not a real PDF.")
    elif extension == "docx":
        if not (len(data) >= 4 and data[:2] == b"PK" and data[2] in (3, 5)):
            raise ValidationError("Invalid DOCX signature. Ensure the file is a valid .docx document.")
    elif extension in ("jpg", "jpeg"):
        if not (len(data) >= 3 and data[:3] == b"\xff\xd8\xff"):
            raise ValidationError("Invalid JPEG signature. Ensure the file is a valid JPG/JPEG image.")
    elif extension == "png":
        if not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValidationError("Invalid PNG signature. Ensure the file is a valid PNG image.")
    elif extension == "txt":
        sample = data[:4096]
        if b"\x00" in sample:
            raise ValidationError("Binary payload detected in .txt upload.")
        control_chars = sum(1 for b in sample if b < 9 or (13 < b < 32))
        if sample and (control_chars / len(sample)) > 0.05:
            raise ValidationError("The .txt file contains unreadable binary characters.")


def validate_job_description(text: str | None) -> str:
    if not isinstance(text, str):
        raise ValidationError("Job description must be provided as text.")
    trimmed = text.strip()
    word_count = len(trimmed.split()) if trimmed else 0
    if word_count < settings.min_jd_words:
        raise ValidationError(
            f"Job description must contain at least {settings.min_jd_words} words (currently {word_count})."
        )
    if len(trimmed) > settings.max_jd_chars:
        raise ValidationError(
            f"Job description exceeds maximum length of {settings.max_jd_chars:,} characters."
        )
    return trimmed
