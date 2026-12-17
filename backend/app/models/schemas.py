"""Pydantic schemas for TalentLens API responses and requests."""

from typing import Literal
from pydantic import BaseModel, Field


class ScoreMetric(BaseModel):
    value: int
    label: str
    formula: str
    explanation: str


class ScoreBreakdown(BaseModel):
    overallMatch: ScoreMetric
    skillsMatch: ScoreMetric
    keywordMatch: ScoreMetric
    textSimilarity: ScoreMetric
    rawCosineSimilarity: float


class SkillMatchItem(BaseModel):
    name: str
    category: str
    status: Literal["matched", "missing", "extra"]
    importance: Literal["required", "preferred", "general"]
    resumeMentions: int
    jdMentions: int


class CategoryCoverage(BaseModel):
    category: str
    matched: int
    required: int
    coveragePct: int


class SkillsReport(BaseModel):
    matched: list[SkillMatchItem]
    missing: list[SkillMatchItem]
    extra: list[SkillMatchItem]
    categoryCoverage: list[CategoryCoverage]


class KeywordItem(BaseModel):
    term: str
    jdScore: float
    jdCount: int
    resumeCount: int
    matched: bool


class KeywordsReport(BaseModel):
    topJobKeywords: list[KeywordItem]
    matchedCount: int
    totalTracked: int


class SectionDiagnostics(BaseModel):
    detectedSections: list[str]
    missingSections: list[str]
    bulletCount: int
    quantifiedBulletCount: int
    quantificationRate: int
    actionVerbCount: int
    wordCount: int
    estimatedYearsMentioned: int | None
    jdYearsRequested: int | None


class WeakAreaItem(BaseModel):
    area: str
    severity: Literal["high", "medium", "low"]
    evidence: str
    impact: str


class RecommendationItem(BaseModel):
    id: str
    category: Literal["Skills", "Keywords", "Experience", "Structure"]
    priority: Literal["high", "medium", "low"]
    title: str
    description: str
    actionItems: list[str]


class DocumentMetadata(BaseModel):
    filename: str
    extension: Literal["pdf", "docx", "txt", "jpg", "jpeg", "png"]
    sizeBytes: int
    wordCount: int
    characterCount: int
    pageCount: int | None = None
    extractionMethod: Literal["text-parser", "vision-ocr", "tesseract-ocr"] = "text-parser"
    textPreview: str


class JobDescriptionStats(BaseModel):
    wordCount: int
    characterCount: int
    detectedSkillCount: int
    extractedKeywordCount: int


class AnalysisResponse(BaseModel):
    analyzedAt: str
    document: DocumentMetadata
    jobDescriptionStats: JobDescriptionStats
    scores: ScoreBreakdown
    skills: SkillsReport
    keywords: KeywordsReport
    diagnostics: SectionDiagnostics
    weakAreas: list[WeakAreaItem]
    recommendations: list[RecommendationItem]
    privacyNotice: str


class TextAnalysisRequest(BaseModel):
    resumeText: str = Field(..., min_length=60)
    resumeFilename: str = "sample_resume.txt"
    jobDescription: str = Field(..., min_length=60)
