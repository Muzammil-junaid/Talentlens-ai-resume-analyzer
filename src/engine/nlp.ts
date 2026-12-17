import type { SectionDiagnostics } from '../types/analysis.ts';

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'also', 'am', 'an', 'and', 'any',
  'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both',
  'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'either',
  'etc', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its',
  'itself', 'just', 'like', 'may', 'me', 'might', 'more', 'most', 'must', 'my', 'myself', 'need',
  'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 'per', 'same', 'shall', 'she', 'should', 'so', 'some',
  'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'use',
  'used', 'using', 'very', 'was', 'we', 'well', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  // Common JD / Resume boilerplate words that add noise to TF-IDF keywords
  'job', 'role', 'position', 'company', 'team', 'work', 'working', 'candidate', 'ideal',
  'looking', 'join', 'responsibilities', 'requirements', 'qualifications', 'preferred',
  'required', 'ability', 'strong', 'excellent', 'good', 'great', 'experience', 'years', 'year',
  'plus', 'including', 'within', 'across', 'based', 'ensure', 'help', 'make', 'build', 'building',
  'develop', 'developing', 'skills', 'knowledge', 'understanding', 'familiarity', 'demonstrated',
  'proven', 'track', 'record', 'equal', 'opportunity', 'employer', 'benefits', 'salary', 'remote',
  'hybrid', 'full', 'time', 'part', 'resume', 'cv', 'summary', 'references', 'available',
  'senior', 'junior', 'staff', 'hands', 'proficient', 'proficiency', 'solid', 'background',
]);

const ACTION_VERBS = new Set([
  'accelerated', 'architected', 'automated', 'built', 'created', 'decreased', 'delivered',
  'deployed', 'designed', 'developed', 'engineered', 'established', 'executed', 'expanded',
  'implemented', 'improved', 'increased', 'integrated', 'launched', 'led', 'managed',
  'mentored', 'migrated', 'modernized', 'optimized', 'orchestrated', 'pioneered', 'reduced',
  'refactored', 'redesigned', 'resolved', 'scaled', 'shipped', 'simplified', 'spearheaded',
  'streamlined', 'tested', 'transformed', 'tuned', 'validated',
]);

const STANDARD_SECTIONS: Array<{ name: string; pattern: RegExp }> = [
  { name: 'Summary', pattern: /^(professional\s+)?(summary|profile|objective|about(\s+me)?)\b/i },
  { name: 'Experience', pattern: /^(work\s+|professional\s+)?(experience|employment(\s+history)?|career\s+history)\b/i },
  { name: 'Skills', pattern: /^(technical\s+|core\s+)?(skills|competencies|technologies|tech\s+stack)\b/i },
  { name: 'Education', pattern: /^education(\s+&\s+certifications)?\b/i },
  { name: 'Projects', pattern: /^(key\s+|selected\s+)?projects\b/i },
  { name: 'Certifications', pattern: /^(certifications?|licenses?(\s+&\s+certifications?)?|awards?)\b/i },
];

export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function tokenize(text: string, removeStopWords = true): string[] {
  const cleaned = text
    .toLowerCase()
    // Preserve compound tech tokens cleanly
    .replace(/\bc\+\+/g, ' cplusplus ')
    .replace(/\bc#/g, ' csharp ')
    .replace(/\.net\b/g, ' dotnet ')
    .replace(/\bci\/cd\b/g, ' cicd ')
    .replace(/\bfull[\s-]stack\b/g, ' fullstack ')
    .replace(/\bback[\s-]end\b/g, ' backend ')
    .replace(/\bfront[\s-]end\b/g, ' frontend ')
    .replace(/node\.js\b/g, ' nodejs ')
    .replace(/next\.js\b/g, ' nextjs ')
    .replace(/react\.js\b/g, ' reactjs ')
    .replace(/vue\.js\b/g, ' vuejs ')
    .replace(/scikit-learn/g, ' scikitlearn ')
    .replace(/tf-idf/g, ' tfidf ')
    .replace(/[^a-z0-9\s-]/g, ' ');

  const rawTokens = cleaned.split(/[\s-]+/).filter(Boolean);
  return rawTokens.filter((token) => {
    if (token.length < 2) return false;
    if (/^\d+$/.test(token)) return false;
    if (removeStopWords && STOP_WORDS.has(token)) return false;
    return true;
  });
}

export function buildNgrams(tokens: string[], maxN = 2): string[] {
  const grams: string[] = [...tokens];
  if (maxN >= 2) {
    for (let i = 0; i < tokens.length - 1; i += 1) {
      grams.push(`${tokens[i]} ${tokens[i + 1]}`);
    }
  }
  return grams;
}

export function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

export function extractYearsMentioned(text: string): number | null {
  const regex = /(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp|in\s+[a-z]+)/gi;
  let maxYears: number | null = null;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const val = parseInt(match[1], 10);
    if (!Number.isNaN(val) && val <= 40) {
      if (maxYears === null || val > maxYears) {
        maxYears = val;
      }
    }
  }

  if (maxYears === null) {
    // Also check generic "3+ years"
    const fallback = /(\d{1,2})\s*\+?\s*(?:years?|yrs?)/gi;
    while ((match = fallback.exec(text)) !== null) {
      const val = parseInt(match[1], 10);
      if (!Number.isNaN(val) && val >= 1 && val <= 35) {
        if (maxYears === null || val > maxYears) {
          maxYears = val;
        }
      }
    }
  }

  return maxYears;
}

export function analyzeResumeStructure(resumeText: string, jdText: string): SectionDiagnostics {
  const lines = resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
  const detectedSet = new Set<string>();

  for (const line of lines) {
    const normalizedHeading = line.replace(/[:\-–—|_#]+$/g, '').trim();
    if (normalizedHeading.length > 48) continue;
    for (const section of STANDARD_SECTIONS) {
      if (section.pattern.test(normalizedHeading)) {
        detectedSet.add(section.name);
      }
    }
  }

  const coreRequired = ['Summary', 'Experience', 'Skills', 'Education'];
  const missingSections = coreRequired.filter((sec) => !detectedSet.has(sec));

  const bulletLines = lines.filter((line) => /^([•\-–—*]|\d+[.)])\s+/.test(line));
  const quantifiedRegex = /(\d+(?:\.\d+)?%|\$[\d,]+(?:\.\d+)?[kKmMbB]?|\b\d{2,}[kKmM]?\+?\b|\b\d+x\b)/;
  let quantifiedBulletCount = 0;
  let actionVerbCount = 0;

  for (const line of bulletLines) {
    if (quantifiedRegex.test(line)) {
      quantifiedBulletCount += 1;
    }
    const stripped = line.replace(/^([•\-–—*]|\d+[.)])\s+/, '').toLowerCase();
    const firstWord = stripped.split(/\s+/)[0]?.replace(/[^a-z]/g, '') || '';
    if (ACTION_VERBS.has(firstWord)) {
      actionVerbCount += 1;
    }
  }

  // If resume uses prose without bullet glyphs, still check sentence-level metrics
  const effectiveBullets = bulletLines.length;
  const quantificationRate =
    effectiveBullets > 0 ? Math.round((quantifiedBulletCount / effectiveBullets) * 100) : 0;

  return {
    detectedSections: Array.from(detectedSet),
    missingSections,
    bulletCount: effectiveBullets,
    quantifiedBulletCount,
    quantificationRate,
    actionVerbCount,
    wordCount: countWords(resumeText),
    estimatedYearsMentioned: extractYearsMentioned(resumeText),
    jdYearsRequested: extractYearsMentioned(jdText),
  };
}
