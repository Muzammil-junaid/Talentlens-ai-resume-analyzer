"""Transparent composite scoring engine."""

from app.models.schemas import ScoreBreakdown, ScoreMetric, SkillMatchItem


def compute_scores(
    matched_skills: list[SkillMatchItem],
    missing_skills: list[SkillMatchItem],
    keyword_match_score: int,
    matched_keywords: int,
    total_tracked_keywords: int,
    text_similarity_score: int,
    raw_cosine_similarity: float,
) -> ScoreBreakdown:
    def weight_of(skill: SkillMatchItem) -> float:
        return 0.5 if skill.importance == "preferred" else 1.0

    matched_weight = sum(weight_of(s) for s in matched_skills)
    total_weight = matched_weight + sum(weight_of(s) for s in missing_skills)

    skills_match_val = round((matched_weight / total_weight) * 100) if total_weight > 0 else 0
    if total_weight > 0:
        overall_val = round(0.45 * skills_match_val + 0.30 * keyword_match_score + 0.25 * text_similarity_score)
        overall_formula = "0.45 × Skills Match + 0.30 × Keyword Match + 0.25 × Text Similarity"
    else:
        overall_val = round(0.55 * keyword_match_score + 0.45 * text_similarity_score)
        overall_formula = "0.55 × Keyword Match + 0.45 × Text Similarity"

    return ScoreBreakdown(
        overallMatch=ScoreMetric(
            value=max(0, min(100, overall_val)),
            label="Overall Match",
            formula=overall_formula,
            explanation="Weighted compatibility score combining skill coverage, job keyword overlap, and TF-IDF document similarity.",
        ),
        skillsMatch=ScoreMetric(
            value=skills_match_val,
            label="Skills Match",
            formula="Weighted Matched JD Skills / Total JD Skills Detected",
            explanation=f"Matched {len(matched_skills)} of {len(matched_skills) + len(missing_skills)} extracted JD skills.",
        ),
        keywordMatch=ScoreMetric(
            value=keyword_match_score,
            label="Keyword Match",
            formula="Matched Top JD Terms / Tracked JD Terms",
            explanation=f"{matched_keywords} of {total_tracked_keywords} high-frequency JD terms appear in the resume.",
        ),
        textSimilarity=ScoreMetric(
            value=text_similarity_score,
            label="Text Similarity",
            formula="TF-IDF Vector Cosine Similarity × 100",
            explanation=f"Direct cosine similarity ({raw_cosine_similarity:.2f}) between L2-normalized TF-IDF vectors.",
        ),
        rawCosineSimilarity=raw_cosine_similarity,
    )
