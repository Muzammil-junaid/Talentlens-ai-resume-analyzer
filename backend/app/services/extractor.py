"""Document text extraction service supporting PDF, DOCX, TXT, JPG, and PNG."""

from io import BytesIO
from docx import Document
from PIL import Image
from pypdf import PdfReader
import pytesseract

from app.core.config import ValidationError, settings
from app.services.nlp_processor import normalize_whitespace


def extract_text_from_bytes(data: bytes, extension: str) -> tuple[str, int | None, str]:
    """Extract normalized text, optional page count, and extraction method."""
    raw_text = ""
    page_count: int | None = None
    extraction_method = "text-parser"

    try:
        if extension == "txt":
            raw_text = data.decode("utf-8", errors="strict")
        elif extension == "docx":
            doc = Document(BytesIO(data))
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            table_cells = [
                cell.text.strip()
                for table in doc.tables
                for row in table.rows
                for cell in row.cells
                if cell.text.strip()
            ]
            raw_text = "\n".join(paragraphs + table_cells)
        elif extension == "pdf":
            reader = PdfReader(BytesIO(data))
            page_count = len(reader.pages)
            pages_text = [page.extract_text() or "" for page in reader.pages]
            raw_text = "\n".join(pages_text)
        elif extension in ("jpg", "jpeg", "png"):
            image = Image.open(BytesIO(data))
            raw_text = pytesseract.image_to_string(image)
            page_count = 1
            extraction_method = "tesseract-ocr"
        else:
            raise ValidationError(f"Unsupported extension: {extension}")
    except ValidationError:
        raise
    except Exception as exc:
        raise ValidationError(
            f"Failed to parse {extension.upper()} document ({exc}). Ensure it is clear, unencrypted, and not corrupted."
        ) from exc

    normalized = normalize_whitespace(raw_text)
    if len(normalized) < settings.min_extracted_chars:
        if extension == "pdf":
            raise ValidationError(
                "No readable text found in this PDF. Export scanned pages as JPG/PNG or a text-selectable PDF."
            )
        if extension in ("jpg", "jpeg", "png"):
            raise ValidationError(
                "Too little readable text could be extracted from this image. Upload a sharper JPG or PNG resume."
            )
        raise ValidationError("The uploaded document is empty or contains too little readable text.")

    return normalized, page_count, extraction_method
