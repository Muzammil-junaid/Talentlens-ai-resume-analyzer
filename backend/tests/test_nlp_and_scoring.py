"""Unit tests for file validation, NLP processing, skill extraction, TF-IDF similarity, and scoring."""

import pytest
from app.core.config import ValidationError, detect_extension, sanitize_filename, validate_magic_bytes
from app.services.extractor import extract_text_from_bytes
from app.services.nlp_processor import analyze_resume_structure, tokenize
from app.services.scoring import compute_scores
from app.services.similarity import analyze_tfidf_and_keywords
from app.services.skill_extractor import compare_skills, extract_skills

SAMPLE_RESUME = """
ALEX RIVERA
PROFESSIONAL SUMMARY
Full-Stack Engineer with 5+ years of experience building Python, FastAPI, React, TypeScript, and PostgreSQL apps.

WORK EXPERIENCE
Senior Engineer — Meridian Analytics
- Architected FastAPI microservices reducing API latency by 42% across 120k monthly documents.
- Implemented Scikit-learn TF-IDF and Cosine Similarity ranking pipelines with Pytest unit testing.

TECHNICAL SKILLS
Python, TypeScript, React, FastAPI, Scikit-learn, TF-IDF, PostgreSQL, Docker, CI/CD, Pytest
EDUCATION
B.S. in Computer Science
"""

SAMPLE_JD = """
Senior Full-Stack & Applied ML Engineer
Requirements:
- 5+ years of experience with Python, FastAPI, TypeScript, React, and PostgreSQL.
- Hands-on NLP experience using Scikit-learn, TF-IDF, and Cosine Similarity.
- Experience with Docker, Kubernetes, AWS, and CI/CD pipelines.
"""


def test_file_validation_and_sanitization() -> None:
    assert detect_extension("resume.pdf") == "pdf"
    assert sanitize_filename("../../etc/passwd.txt") == "passwd.txt"
    with pytest.raises(ValidationError):
        detect_extension("payload.exe")
    with pytest.raises(ValidationError):
        validate_magic_bytes(b"Not a PDF", "pdf")
    with pytest.raises(ValidationError):
        validate_magic_bytes(b"", "txt")


def test_txt_extraction_and_empty_rejection() -> None:
    text, pages = extract_text_from_bytes(SAMPLE_RESUME.encode("utf-8"), "txt")
    assert "ALEX RIVERA" in text
    assert pages is None
    with pytest.raises(ValidationError):
        extract_text_from_bytes(b"too short", "txt")


def test_skill_extraction_and_comparison() -> None:
    skills = extract_skills("Built APIs with Python3, FastAPI, Postgres, C++, and CI/CD.")
    assert "Python" in skills
    assert "FastAPI" in skills
    assert "PostgreSQL" in skills
    assert "C++" in skills
    assert "CI/CD" in skills

    report = compare_skills(SAMPLE_RESUME, SAMPLE_JD)
    matched_names = {s.name for s in report.matched}
    missing_names = {s.name for s in report.missing}
    assert "FastAPI" in matched_names
    assert "Kubernetes" in missing_names


def test_tfidf_similarity_and_scoring() -> None:
    tokens = tokenize("Python FastAPI PostgreSQL Docker", remove_stopwords=True)
    assert "python" in tokens
    cos, sim_score, kws, kw_score, matched_kw = analyze_tfidf_and_keywords(SAMPLE_RESUME, SAMPLE_JD)
    assert 0.0 < cos <= 1.0
    assert 0 <= sim_score <= 100
    assert len(kws) > 0

    report = compare_skills(SAMPLE_RESUME, SAMPLE_JD)
    scores = compute_scores(
        matched_skills=report.matched,
        missing_skills=report.missing,
        keyword_match_score=kw_score,
        matched_keywords=matched_kw,
        total_tracked_keywords=len(kws),
        text_similarity_score=sim_score,
        raw_cosine_similarity=cos,
    )
    assert 0 <= scores.overallMatch.value <= 100
    diag = analyze_resume_structure(SAMPLE_RESUME, SAMPLE_JD)
    assert "Experience" in diag.detectedSections
    assert diag.quantificationRate > 0
