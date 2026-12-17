import { analyzeResumeStructure, countWords, normalizeWhitespace } from './nlp.ts';
import { identifyWeakAreasAndRecommendations } from './recommendations.ts';
import { computeScores } from './scoring.ts';
import { analyzeTfidfAndKeywords } from './similarity.ts';
import { compareSkills } from './skills.ts';
import type { AnalysisResponse, SupportedExtension } from '../types/analysis.ts';

export function runAnalysisPipeline(params: {
  resumeText: string;
  jobDescription: string;
  documentMeta: {
    filename: string;
    extension: SupportedExtension;
    sizeBytes: number;
    pageCount: number | null;
    extractionMethod?: 'text-parser' | 'vision-ocr' | 'tesseract-ocr';
  };
  privacyNotice?: string;
}): AnalysisResponse {
  const cleanResume = normalizeWhitespace(params.resumeText);
  const cleanJd = normalizeWhitespace(params.jobDescription);

  const skillComparison = compareSkills(cleanResume, cleanJd);
  const similarityResult = analyzeTfidfAndKeywords(cleanResume, cleanJd, 18);
  const diagnostics = analyzeResumeStructure(cleanResume, cleanJd);

  const scores = computeScores({
    matchedSkills: skillComparison.matched,
    missingSkills: skillComparison.missing,
    keywordMatchScore: similarityResult.keywordMatchScore,
    matchedKeywords: similarityResult.matchedKeywordCount,
    totalTrackedKeywords: similarityResult.topJobKeywords.length,
    textSimilarityScore: similarityResult.textSimilarityScore,
    rawCosineSimilarity: similarityResult.rawCosineSimilarity,
  });

  const { weakAreas, recommendations } = identifyWeakAreasAndRecommendations({
    scores,
    matchedSkills: skillComparison.matched,
    missingSkills: skillComparison.missing,
    topJobKeywords: similarityResult.topJobKeywords,
    diagnostics,
  });

  return {
    analyzedAt: new Date().toISOString(),
    document: {
      filename: params.documentMeta.filename,
      extension: params.documentMeta.extension,
      sizeBytes: params.documentMeta.sizeBytes,
      wordCount: countWords(cleanResume),
      characterCount: cleanResume.length,
      pageCount: params.documentMeta.pageCount,
      extractionMethod: params.documentMeta.extractionMethod ?? 'text-parser',
      textPreview: cleanResume.slice(0, 4000),
    },
    jobDescriptionStats: {
      wordCount: countWords(cleanJd),
      characterCount: cleanJd.length,
      detectedSkillCount:
        skillComparison.matched.length + skillComparison.missing.length,
      extractedKeywordCount: similarityResult.topJobKeywords.length,
    },
    scores,
    skills: skillComparison,
    keywords: {
      topJobKeywords: similarityResult.topJobKeywords,
      matchedCount: similarityResult.matchedKeywordCount,
      totalTracked: similarityResult.topJobKeywords.length,
    },
    diagnostics,
    weakAreas,
    recommendations,
    privacyNotice:
      params.privacyNotice ??
      'Processed transiently in server memory. Your resume file and extracted text are never saved to disk or logged.',
  };
}
