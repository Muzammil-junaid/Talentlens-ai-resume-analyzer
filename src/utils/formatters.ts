import type { AnalysisResponse } from '../types/analysis';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getScoreRating(score: number): {
  label: string;
  toneClass: string;
  barColor: string;
} {
  if (score >= 75) {
    return {
      label: 'Strong Alignment',
      toneClass: 'text-emerald-700',
      barColor: '#059669',
    };
  }
  if (score >= 50) {
    return {
      label: 'Moderate Alignment',
      toneClass: 'text-amber-700',
      barColor: '#D97706',
    };
  }
  return {
    label: 'Low Alignment',
    toneClass: 'text-rose-700',
    barColor: '#DC2626',
  };
}

export function buildMarkdownReport(data: AnalysisResponse): string {
  const lines: string[] = [
    `# TalentLens Compatibility Report`,
    `Document: ${data.document.filename} (${data.document.extension.toUpperCase()} · ${formatBytes(data.document.sizeBytes)})`,
    `Analyzed: ${new Date(data.analyzedAt).toLocaleString()}`,
    '',
    `## Score Summary`,
    `- **Overall Match**: ${data.scores.overallMatch.value}% — ${data.scores.overallMatch.formula}`,
    `- **Skills Match**: ${data.scores.skillsMatch.value}% — ${data.scores.skillsMatch.explanation}`,
    `- **Keyword Match**: ${data.scores.keywordMatch.value}% — ${data.scores.keywordMatch.explanation}`,
    `- **Text Similarity**: ${data.scores.textSimilarity.value}% (Cosine: ${data.scores.rawCosineSimilarity})`,
    '',
    `## Matched Skills (${data.skills.matched.length})`,
    data.skills.matched.map((s) => `- ${s.name} (${s.category})`).join('\n') || '- None detected',
    '',
    `## Missing Skills (${data.skills.missing.length})`,
    data.skills.missing.map((s) => `- ${s.name} (${s.importance} · ${s.category})`).join('\n') || '- None',
    '',
    `## Actionable Recommendations`,
    ...data.recommendations.flatMap((rec) => [
      `### ${rec.title} [${rec.priority.toUpperCase()}]`,
      rec.description,
      ...rec.actionItems.map((item) => `- ${item}`),
      '',
    ]),
  ];
  return lines.join('\n');
}
