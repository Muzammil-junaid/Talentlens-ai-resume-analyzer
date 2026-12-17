import type {
  KeywordItem,
  RecommendationItem,
  ScoreBreakdown,
  SectionDiagnostics,
  SkillMatchItem,
  WeakAreaItem,
} from '../types/analysis.ts';

export function identifyWeakAreasAndRecommendations(params: {
  scores: ScoreBreakdown;
  matchedSkills: SkillMatchItem[];
  missingSkills: SkillMatchItem[];
  topJobKeywords: KeywordItem[];
  diagnostics: SectionDiagnostics;
}): {
  weakAreas: WeakAreaItem[];
  recommendations: RecommendationItem[];
} {
  const { scores, matchedSkills, missingSkills, topJobKeywords, diagnostics } = params;
  const weakAreas: WeakAreaItem[] = [];
  const recommendations: RecommendationItem[] = [];

  const missingRequired = missingSkills.filter((s) => s.importance === 'required');
  const missingPreferred = missingSkills.filter((s) => s.importance === 'preferred');
  const missingKeywords = topJobKeywords.filter((k) => !k.matched);

  // 1. Missing required skills check
  if (missingRequired.length > 0) {
    const topMissingNames = missingRequired.slice(0, 6).map((s) => s.name);
    weakAreas.push({
      area: 'Core Skill Coverage Gap',
      severity: missingRequired.length >= 4 || scores.skillsMatch.value < 55 ? 'high' : 'medium',
      evidence: `${missingRequired.length} required skill${
        missingRequired.length === 1 ? '' : 's'
      } from the job description were not detected (${topMissingNames.join(', ')}).`,
      impact:
        'Applicant tracking systems and technical screeners typically filter early on core stack requirements.',
    });

    recommendations.push({
      id: 'rec-missing-skills',
      category: 'Skills',
      priority: 'high',
      title: 'Highlight Authentic Missing Stack Skills',
      description:
        'Review the required technologies absent from your resume. Only add skills you have genuinely used in production, coursework, or personal projects—never fabricate experience.',
      actionItems: [
        `Verify whether you have hands-on experience with: ${topMissingNames.join(', ')}.`,
        'If you use synonyms or umbrella terms (e.g., "K8s" or "Postgres"), spell out standard industry names alongside abbreviations.',
        ...(missingPreferred.length > 0
          ? [
              `Preferred/bonus skills to surface if applicable: ${missingPreferred
                .slice(0, 4)
                .map((s) => s.name)
                .join(', ')}.`,
            ]
          : []),
      ],
    });
  }

  // 2. Keyword & terminology alignment
  if (missingKeywords.length >= 3 || scores.keywordMatch.value < 65) {
    const sampleMissingKw = missingKeywords.slice(0, 6).map((k) => k.term);
    weakAreas.push({
      area: 'Domain Terminology & Keyword Alignment',
      severity: scores.keywordMatch.value < 45 ? 'high' : 'medium',
      evidence: `${missingKeywords.length} of ${topJobKeywords.length} high-importance terms from the job posting do not appear in your resume (e.g., ${sampleMissingKw
        .slice(0, 4)
        .join(', ')}).`,
      impact:
        'Low lexical overlap reduces TF-IDF cosine similarity and may obscure relevant domain expertise during initial screening.',
    });

    recommendations.push({
      id: 'rec-keywords',
      category: 'Keywords',
      priority: scores.keywordMatch.value < 50 ? 'high' : 'medium',
      title: 'Mirror Authentic Job Description Terminology',
      description:
        'Where your actual work matches the role responsibilities, use the same phrasing and domain terms found in the job description rather than internal company jargon.',
      actionItems: [
        `Incorporate relevant terms truthfully where they reflect real work: ${sampleMissingKw.join(', ')}.`,
        'Place high-signal domain terms naturally inside your Professional Summary and top 2 Experience roles.',
      ],
    });
  }

  // 3. Quantified achievements & impact bullets
  if (diagnostics.bulletCount > 0 && diagnostics.quantificationRate < 35) {
    weakAreas.push({
      area: 'Under-Quantified Experience Bullets',
      severity: diagnostics.quantificationRate < 20 ? 'high' : 'medium',
      evidence: `Only ${diagnostics.quantifiedBulletCount} of ${diagnostics.bulletCount} bullet points (${diagnostics.quantificationRate}%) contain measurable metrics (percentages, latency, revenue, or scale).`,
      impact:
        'Unquantified responsibilities read as task lists rather than measurable engineering or business impact.',
    });

    recommendations.push({
      id: 'rec-quantify',
      category: 'Experience',
      priority: 'high',
      title: 'Quantify Outcomes in Experience Bullets',
      description:
        'Strengthen existing achievement statements with real metrics you directly observed (response time reductions, test coverage gains, user volume, or delivery velocity).',
      actionItems: [
        'Rewrite task-oriented bullets using the Action + Context + Measurable Result pattern.',
        'Aim for at least 40–60% of experience bullets to include an honest, verifiable number or scale indicator.',
      ],
    });
  } else if (diagnostics.bulletCount < 4) {
    weakAreas.push({
      area: 'Limited Scannable Bullet Structure',
      severity: 'medium',
      evidence: `Detected only ${diagnostics.bulletCount} structured bullet point${
        diagnostics.bulletCount === 1 ? '' : 's'
      } in the document.`,
      impact:
        'Dense paragraphs make it harder for recruiters and parsers to isolate concrete accomplishments in a 10-second scan.',
    });

    recommendations.push({
      id: 'rec-bullets',
      category: 'Structure',
      priority: 'medium',
      title: 'Break Dense Paragraphs into Scannable Bullets',
      description:
        'Convert long narrative blocks under your experience roles into concise 1–2 line bullet points leading with strong action verbs.',
      actionItems: [
        'Start each bullet with a past-tense impact verb (e.g., Architected, Automated, Reduced, Shipped).',
        'Keep each role to 3–5 focused bullets highlighting outcomes relevant to this specific job.',
      ],
    });
  }

  // 4. Missing standard sections or length anomalies
  if (diagnostics.missingSections.length > 0) {
    weakAreas.push({
      area: 'Missing Standard Resume Sections',
      severity: diagnostics.missingSections.includes('Experience') ? 'high' : 'low',
      evidence: `Standard section heading${
        diagnostics.missingSections.length === 1 ? '' : 's'
      } not clearly labeled: ${diagnostics.missingSections.join(', ')}.`,
      impact:
        'Non-standard headings can cause automated parsers to misclassify work history or technical skills.',
    });

    recommendations.push({
      id: 'rec-sections',
      category: 'Structure',
      priority: diagnostics.missingSections.includes('Experience') ? 'high' : 'low',
      title: 'Use Clear, Standard Section Headings',
      description:
        'Explicitly label core sections so both human reviewers and parsing tools immediately locate your qualifications.',
      actionItems: [
        `Add or rename headings to standard labels: ${diagnostics.missingSections.join(', ')}.`,
        'Place Technical Skills and Professional Experience cleanly near the top third of page 1.',
      ],
    });
  }

  // 5. Experience years comparison (informative, non-punitive)
  if (
    diagnostics.jdYearsRequested !== null &&
    diagnostics.estimatedYearsMentioned !== null &&
    diagnostics.estimatedYearsMentioned < diagnostics.jdYearsRequested
  ) {
    weakAreas.push({
      area: 'Years of Experience Alignment',
      severity:
        diagnostics.jdYearsRequested - diagnostics.estimatedYearsMentioned >= 3 ? 'medium' : 'low',
      evidence: `The job description references ${diagnostics.jdYearsRequested}+ years of experience, whereas your resume explicitly mentions ${diagnostics.estimatedYearsMentioned} years.`,
      impact:
        'Emphasizing scope, ownership, and complexity helps offset fewer calendar years.',
    });

    recommendations.push({
      id: 'rec-experience-scope',
      category: 'Experience',
      priority: 'medium',
      title: 'Emphasize Ownership Scope & Relevant Projects',
      description:
        'Without inflating dates or titles, foreground system complexity, production ownership, and relevant matched skills to demonstrate readiness.',
      actionItems: [
        matchedSkills.length > 0
          ? `Feature your proven strengths (${matchedSkills
              .slice(0, 4)
              .map((s) => s.name)
              .join(', ')}) prominently in your top role and summary.`
          : 'Surface relevant technical projects and production responsibilities at the top of your resume.',
        'Include links to live technical portfolios, GitHub repositories, or architecture write-ups if available.',
      ],
    });
  }

  // 6. Always provide a tailored reinforcement tip when alignment is already strong
  if (recommendations.length === 0 || scores.overallMatch.value >= 75) {
    recommendations.push({
      id: 'rec-tailor-summary',
      category: 'Structure',
      priority: 'low',
      title: 'Tailor Your Top Summary for This Specific Role',
      description:
        'Your core alignment is strong. Sharpening the opening 2–3 lines to directly reflect the target role priorities maximizes first-impression clarity.',
      actionItems: [
        matchedSkills.length > 0
          ? `Lead your Professional Summary with your matched core strengths: ${matchedSkills
              .slice(0, 5)
              .map((s) => s.name)
              .join(', ')}.`
          : 'Summarize your strongest domain achievements in the first 3 lines of your resume.',
        'Verify consistent formatting, clean whitespace, and zero typos before submitting.',
      ],
    });
  }

  return { weakAreas, recommendations };
}
