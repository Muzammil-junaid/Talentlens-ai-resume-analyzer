import type { ScoreBreakdown, SkillMatchItem } from '../types/analysis.ts';

export function computeScores(params: {
  matchedSkills: SkillMatchItem[];
  missingSkills: SkillMatchItem[];
  keywordMatchScore: number;
  matchedKeywords: number;
  totalTrackedKeywords: number;
  textSimilarityScore: number;
  rawCosineSimilarity: number;
}): ScoreBreakdown {
  const {
    matchedSkills,
    missingSkills,
    keywordMatchScore,
    matchedKeywords,
    totalTrackedKeywords,
    textSimilarityScore,
    rawCosineSimilarity,
  } = params;

  // Weight required skills (1.0) higher than preferred skills (0.5)
  const weightOf = (s: SkillMatchItem) => (s.importance === 'preferred' ? 0.5 : 1.0);
  const matchedWeight = matchedSkills.reduce((acc, s) => acc + weightOf(s), 0);
  const totalWeight =
    matchedWeight + missingSkills.reduce((acc, s) => acc + weightOf(s), 0);

  const skillsMatchVal =
    totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;

  // Weighted composite overall score:
  // 45% Skills Match + 30% Keyword Overlap + 25% TF-IDF Cosine Text Similarity
  const overallVal =
    totalWeight > 0
      ? Math.round(0.45 * skillsMatchVal + 0.30 * keywordMatchScore + 0.25 * textSimilarityScore)
      : Math.round(0.55 * keywordMatchScore + 0.45 * textSimilarityScore);

  return {
    overallMatch: {
      value: Math.max(0, Math.min(100, overallVal)),
      label: 'Overall Match',
      formula:
        totalWeight > 0
          ? '0.45 × Skills Match + 0.30 × Keyword Match + 0.25 × Text Similarity'
          : '0.55 × Keyword Match + 0.45 × Text Similarity',
      explanation:
        'Weighted compatibility score combining structured skill coverage, high-signal job keyword overlap, and TF-IDF document similarity.',
    },
    skillsMatch: {
      value: skillsMatchVal,
      label: 'Skills Match',
      formula: 'Weighted Matched JD Skills / Total JD Skills Detected',
      explanation: `Matched ${matchedSkills.length} of ${
        matchedSkills.length + missingSkills.length
      } skills extracted from the job description (required skills weighted 2× vs. preferred).`,
    },
    keywordMatch: {
      value: keywordMatchScore,
      label: 'Keyword Match',
      formula: 'Matched Top JD Terms / Tracked JD Terms',
      explanation: `${matchedKeywords} of ${totalTrackedKeywords} high-frequency domain terms from the job description appear in your resume.`,
    },
    textSimilarity: {
      value: textSimilarityScore,
      label: 'Text Similarity',
      formula: 'TF-IDF Vector Cosine Similarity × 100',
      explanation: `Direct cosine similarity (${rawCosineSimilarity.toFixed(
        2
      )}) between L2-normalized TF-IDF vectors of the resume and job description.`,
    },
    rawCosineSimilarity,
  };
}
