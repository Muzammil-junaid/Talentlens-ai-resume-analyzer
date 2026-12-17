"""Truthful weak-area detection and resume improvement recommendation engine."""

from app.models.schemas import (
    KeywordItem,
    RecommendationItem,
    ScoreBreakdown,
    SectionDiagnostics,
    SkillMatchItem,
    WeakAreaItem,
)


def generate_weak_areas_and_recommendations(
    scores: ScoreBreakdown,
    matched_skills: list[SkillMatchItem],
    missing_skills: list[SkillMatchItem],
    top_keywords: list[KeywordItem],
    diagnostics: SectionDiagnostics,
) -> tuple[list[WeakAreaItem], list[RecommendationItem]]:
    weak_areas: list[WeakAreaItem] = []
    recommendations: list[RecommendationItem] = []

    missing_required = [s for s in missing_skills if s.importance == "required"]
    missing_preferred = [s for s in missing_skills if s.importance == "preferred"]
    missing_kw = [k for k in top_keywords if not k.matched]

    if missing_required:
        names = [s.name for s in missing_required[:6]]
        weak_areas.append(
            WeakAreaItem(
                area="Core Skill Coverage Gap",
                severity="high" if len(missing_required) >= 4 or scores.skillsMatch.value < 55 else "medium",
                evidence=f"{len(missing_required)} required job skills were not detected ({', '.join(names)}).",
                impact="Technical screeners and ATS filters often prioritize core required stack alignment.",
            )
        )
        actions = [
            f"Verify whether you have hands-on experience with: {', '.join(names)}.",
            "Use standard industry technology names alongside abbreviations where truthful.",
        ]
        if missing_preferred:
            actions.append(
                f"Preferred skills to surface if possessed: {', '.join(s.name for s in missing_preferred[:4])}."
            )
        recommendations.append(
            RecommendationItem(
                id="rec-missing-skills",
                category="Skills",
                priority="high",
                title="Highlight Authentic Missing Stack Skills",
                description="Only add skills you have genuinely practiced in production, coursework, or projects—never fabricate qualifications.",
                actionItems=actions,
            )
        )

    if len(missing_kw) >= 3 or scores.keywordMatch.value < 65:
        kw_sample = [k.term for k in missing_kw[:6]]
        weak_areas.append(
            WeakAreaItem(
                area="Domain Terminology Alignment",
                severity="high" if scores.keywordMatch.value < 45 else "medium",
                evidence=f"{len(missing_kw)} of {len(top_keywords)} high-frequency job terms are absent.",
                impact="Lower lexical overlap reduces TF-IDF cosine similarity and obscures domain fit.",
            )
        )
        recommendations.append(
            RecommendationItem(
                id="rec-keywords",
                category="Keywords",
                priority="high" if scores.keywordMatch.value < 50 else "medium",
                title="Mirror Authentic Job Description Terminology",
                description="Align phrasing with standard terms from the posting wherever it accurately describes your work.",
                actionItems=[
                    f"Incorporate relevant terms truthfully where applicable: {', '.join(kw_sample)}.",
                    "Include domain terminology naturally in your Summary and most recent Experience bullets.",
                ],
            )
        )

    if diagnostics.bulletCount > 0 and diagnostics.quantificationRate < 35:
        weak_areas.append(
            WeakAreaItem(
                area="Under-Quantified Experience Bullets",
                severity="high" if diagnostics.quantificationRate < 20 else "medium",
                evidence=f"Only {diagnostics.quantifiedBulletCount} of {diagnostics.bulletCount} bullets ({diagnostics.quantificationRate}%) contain measurable metrics.",
                impact="Unquantified bullets read as duties rather than measurable engineering outcomes.",
            )
        )
        recommendations.append(
            RecommendationItem(
                id="rec-quantify",
                category="Experience",
                priority="high",
                title="Quantify Outcomes in Experience Bullets",
                description="Add real, verifiable metrics you directly observed (latency reduction, coverage gains, user scale).",
                actionItems=[
                    "Structure bullets with Action + Context + Measurable Outcome.",
                    "Aim for 40-60% of experience bullets to feature concrete scale or performance figures.",
                ],
            )
        )

    if diagnostics.missingSections:
        weak_areas.append(
            WeakAreaItem(
                area="Missing Standard Resume Sections",
                severity="high" if "Experience" in diagnostics.missingSections else "low",
                evidence=f"Missing standard headings: {', '.join(diagnostics.missingSections)}.",
                impact="Clear section headers improve readability and automated parser accuracy.",
            )
        )
        recommendations.append(
            RecommendationItem(
                id="rec-sections",
                category="Structure",
                priority="high" if "Experience" in diagnostics.missingSections else "low",
                title="Use Clear, Standard Section Headings",
                description="Label core resume sections consistently so reviewers locate qualifications immediately.",
                actionItems=[
                    f"Add standard section titles for: {', '.join(diagnostics.missingSections)}.",
                ],
            )
        )

    if not recommendations or scores.overallMatch.value >= 75:
        matched_names = ", ".join(s.name for s in matched_skills[:5])
        recommendations.append(
            RecommendationItem(
                id="rec-tailor-summary",
                category="Structure",
                priority="low",
                title="Tailor Your Top Summary for This Specific Role",
                description="Your baseline alignment is solid. Sharpen your opening lines to foreground the most relevant strengths.",
                actionItems=[
                    f"Lead your Summary with proven matched strengths ({matched_names})."
                    if matched_names
                    else "Highlight your strongest role-relevant outcomes in the top 3 lines.",
                ],
            )
        )

    return weak_areas, recommendations
