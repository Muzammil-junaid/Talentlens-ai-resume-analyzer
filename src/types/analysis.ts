export type SupportedExtension = 'pdf' | 'docx' | 'txt' | 'jpg' | 'jpeg' | 'png';

export interface ScoreMetric {
  value: number;
  label: string;
  formula: string;
  explanation: string;
}

export interface ScoreBreakdown {
  overallMatch: ScoreMetric;
  skillsMatch: ScoreMetric;
  keywordMatch: ScoreMetric;
  textSimilarity: ScoreMetric;
  rawCosineSimilarity: number;
}

export type SkillCategory =
  | 'Languages'
  | 'Frontend'
  | 'Backend & APIs'
  | 'AI & Machine Learning'
  | 'Data & Databases'
  | 'Cloud & DevOps'
  | 'Testing & Quality'
  | 'Architecture & Practices';

export interface SkillMatchItem {
  name: string;
  category: SkillCategory;
  status: 'matched' | 'missing' | 'extra';
  importance: 'required' | 'preferred' | 'general';
  resumeMentions: number;
  jdMentions: number;
}

export interface CategoryCoverage {
  category: SkillCategory;
  matched: number;
  required: number;
  coveragePct: number;
}

export interface KeywordItem {
  term: string;
  jdScore: number;
  jdCount: number;
  resumeCount: number;
  matched: boolean;
}

export interface SectionDiagnostics {
  detectedSections: string[];
  missingSections: string[];
  bulletCount: number;
  quantifiedBulletCount: number;
  quantificationRate: number;
  actionVerbCount: number;
  wordCount: number;
  estimatedYearsMentioned: number | null;
  jdYearsRequested: number | null;
}

export interface WeakAreaItem {
  area: string;
  severity: 'high' | 'medium' | 'low';
  evidence: string;
  impact: string;
}

export interface RecommendationItem {
  id: string;
  category: 'Skills' | 'Keywords' | 'Experience' | 'Structure';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionItems: string[];
}

export interface DocumentMetadata {
  filename: string;
  extension: SupportedExtension;
  sizeBytes: number;
  wordCount: number;
  characterCount: number;
  pageCount: number | null;
  extractionMethod: 'text-parser' | 'vision-ocr' | 'tesseract-ocr';
  textPreview: string;
}

export interface AnalysisResponse {
  analyzedAt: string;
  document: DocumentMetadata;
  jobDescriptionStats: {
    wordCount: number;
    characterCount: number;
    detectedSkillCount: number;
    extractedKeywordCount: number;
  };
  scores: ScoreBreakdown;
  skills: {
    matched: SkillMatchItem[];
    missing: SkillMatchItem[];
    extra: SkillMatchItem[];
    categoryCoverage: CategoryCoverage[];
  };
  keywords: {
    topJobKeywords: KeywordItem[];
    matchedCount: number;
    totalTracked: number;
  };
  diagnostics: SectionDiagnostics;
  weakAreas: WeakAreaItem[];
  recommendations: RecommendationItem[];
  privacyNotice: string;
}

export interface SampleDataset {
  resumeFilename: string;
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
}
