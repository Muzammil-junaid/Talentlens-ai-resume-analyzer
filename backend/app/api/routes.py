"""FastAPI route definitions for TalentLens."""

from datetime import datetime, timezone
from fastapi import APIRouter, File, Form, UploadFile

from app.core.config import (
    ValidationError,
    detect_extension,
    sanitize_filename,
    settings,
    validate_job_description,
    validate_magic_bytes,
)
from app.models.schemas import AnalysisResponse, KeywordsReport, TextAnalysisRequest
from app.services.extractor import extract_text_from_bytes
from app.services.nlp_processor import analyze_resume_structure, count_words, normalize_whitespace
from app.services.recommendations import generate_weak_areas_and_recommendations
from app.services.scoring import compute_scores
from app.services.similarity import analyze_tfidf_and_keywords
from app.services.skill_extractor import compare_skills

router = APIRouter(prefix="/api", tags=["TalentLens"])


def _run_pipeline(
    resume_text: str,
    job_description: str,
    filename: str,
    extension: str,
    size_bytes: int,
    page_count: int | None,
    extraction_method: str = "text-parser",
) -> AnalysisResponse:
    clean_resume = normalize_whitespace(resume_text)
    clean_jd = validate_job_description(job_description)

    skills_report = compare_skills(clean_resume, clean_jd)
    raw_cosine, sim_score, top_kw, kw_score, matched_kw = analyze_tfidf_and_keywords(
        clean_resume, clean_jd
    )
    diagnostics = analyze_resume_structure(clean_resume, clean_jd)
    scores = compute_scores(
        matched_skills=skills_report.matched,
        missing_skills=skills_report.missing,
        keyword_match_score=kw_score,
        matched_keywords=matched_kw,
        total_tracked_keywords=len(top_kw),
        text_similarity_score=sim_score,
        raw_cosine_similarity=raw_cosine,
    )
    weak_areas, recommendations = generate_weak_areas_and_recommendations(
        scores=scores,
        matched_skills=skills_report.matched,
        missing_skills=skills_report.missing,
        top_keywords=top_kw,
        diagnostics=diagnostics,
    )

    return AnalysisResponse(
        analyzedAt=datetime.now(timezone.utc).isoformat(),
        document={
            "filename": filename,
            "extension": extension,  # type: ignore[arg-type]
            "sizeBytes": size_bytes,
            "wordCount": count_words(clean_resume),
            "characterCount": len(clean_resume),
            "pageCount": page_count,
            "extractionMethod": extraction_method,  # type: ignore[arg-type]
            "textPreview": clean_resume[:4000],
        },
        jobDescriptionStats={
            "wordCount": count_words(clean_jd),
            "characterCount": len(clean_jd),
            "detectedSkillCount": len(skills_report.matched) + len(skills_report.missing),
            "extractedKeywordCount": len(top_kw),
        },
        scores=scores,
        skills=skills_report,
        keywords=KeywordsReport(
            topJobKeywords=top_kw,
            matchedCount=matched_kw,
            totalTracked=len(top_kw),
        ),
        diagnostics=diagnostics,
        weakAreas=weak_areas,
        recommendations=recommendations,
        privacyNotice="Processed transiently in memory. Uploaded resumes are never stored permanently or logged.",
    )


@router.get("/health")
async def health_check() -> dict[str, object]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "maxFileSizeBytes": settings.max_file_size_bytes,
        "supportedFormats": list(settings.allowed_extensions),
    }


@router.post("/extract")
async def extract_resume(resume: UploadFile = File(...)) -> dict[str, object]:
    filename = sanitize_filename(resume.filename)
    extension = detect_extension(filename)
    payload = await resume.read()
    validate_magic_bytes(payload, extension)
    text, page_count, extraction_method = extract_text_from_bytes(payload, extension)
    return {
        "filename": filename,
        "extension": extension,
        "sizeBytes": len(payload),
        "pageCount": page_count,
        "extractionMethod": extraction_method,
        "characterCount": len(text),
        "textPreview": text[:4000],
    }


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_resume(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...),
) -> AnalysisResponse:
    filename = sanitize_filename(resume.filename)
    extension = detect_extension(filename)
    payload = await resume.read()
    validate_magic_bytes(payload, extension)
    text, page_count, extraction_method = extract_text_from_bytes(payload, extension)
    return _run_pipeline(
        text, jobDescription, filename, extension, len(payload), page_count, extraction_method
    )


@router.post("/analyze-text", response_model=AnalysisResponse)
async def analyze_resume_text(body: TextAnalysisRequest) -> AnalysisResponse:
    if len(body.resumeText.strip()) < settings.min_extracted_chars:
        raise ValidationError("Resume text is too short for analysis.")
    return _run_pipeline(
        resume_text=body.resumeText,
        job_description=body.jobDescription,
        filename=sanitize_filename(body.resumeFilename),
        extension="txt",
        size_bytes=len(body.resumeText.encode("utf-8")),
        page_count=None,
    )
