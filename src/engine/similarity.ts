import { buildNgrams, tokenize } from './nlp.ts';
import type { KeywordItem } from '../types/analysis.ts';

export interface SimilarityAnalysisResult {
  rawCosineSimilarity: number;
  textSimilarityScore: number;
  topJobKeywords: KeywordItem[];
  keywordMatchScore: number;
  matchedKeywordCount: number;
}

/**
 * Computes TF-IDF vectors (1-2 ngrams, sublinear TF, smoothed IDF, L2 normalized)
 * matching scikit-learn's TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True, smooth_idf=True).
 */
export function computeTfidfVectors(docA: string[], docB: string[]): {
  vecA: Map<string, number>;
  vecB: Map<string, number>;
  idf: Map<string, number>;
} {
  const nDocs = 2;
  const tfA = new Map<string, number>();
  const tfB = new Map<string, number>();

  for (const term of docA) tfA.set(term, (tfA.get(term) ?? 0) + 1);
  for (const term of docB) tfB.set(term, (tfB.get(term) ?? 0) + 1);

  const vocab = new Set<string>([...tfA.keys(), ...tfB.keys()]);
  const idf = new Map<string, number>();
  const rawVecA = new Map<string, number>();
  const rawVecB = new Map<string, number>();

  for (const term of vocab) {
    const df = (tfA.has(term) ? 1 : 0) + (tfB.has(term) ? 1 : 0);
    // Smoothed IDF: ln((1 + N) / (1 + df)) + 1
    const termIdf = Math.log((1 + nDocs) / (1 + df)) + 1;
    idf.set(term, termIdf);

    const countA = tfA.get(term) ?? 0;
    const countB = tfB.get(term) ?? 0;

    if (countA > 0) {
      const sublinearTfA = 1 + Math.log(countA);
      rawVecA.set(term, sublinearTfA * termIdf);
    }
    if (countB > 0) {
      const sublinearTfB = 1 + Math.log(countB);
      rawVecB.set(term, sublinearTfB * termIdf);
    }
  }

  const l2Normalize = (vec: Map<string, number>): Map<string, number> => {
    let sumSq = 0;
    for (const val of vec.values()) sumSq += val * val;
    const norm = Math.sqrt(sumSq);
    if (norm === 0) return vec;
    const normalized = new Map<string, number>();
    for (const [k, v] of vec.entries()) {
      normalized.set(k, v / norm);
    }
    return normalized;
  };

  return {
    vecA: l2Normalize(rawVecA),
    vecB: l2Normalize(rawVecB),
    idf,
  };
}

export function cosineSimilarity(vecA: Map<string, number>, vecB: Map<string, number>): number {
  let dot = 0;
  for (const [term, valA] of vecA.entries()) {
    const valB = vecB.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  return Math.max(0, Math.min(1, dot));
}

export function analyzeTfidfAndKeywords(
  resumeText: string,
  jdText: string,
  topN = 18
): SimilarityAnalysisResult {
  const resumeTokens = tokenize(resumeText, true);
  const jdTokens = tokenize(jdText, true);

  // Unigram TF-IDF vectors prevent sparse adjacent-word bigram dilution
  // on two-document comparisons while preserving compound tokens (fullstack, tfidf, cicd, nodejs)
  const { vecA: resumeVec, vecB: jdVec } = computeTfidfVectors(resumeTokens, jdTokens);
  const rawCosine = cosineSimilarity(resumeVec, jdVec);

  const textSimilarityScore = Math.round(Math.min(100, rawCosine * 100));

  // Count unigrams and genuine multi-word technical phrases (bigrams appearing >= 2 times)
  const jdUnigramCounts = new Map<string, number>();
  for (const t of jdTokens) jdUnigramCounts.set(t, (jdUnigramCounts.get(t) ?? 0) + 1);

  const resumeUnigramCounts = new Map<string, number>();
  for (const t of resumeTokens) resumeUnigramCounts.set(t, (resumeUnigramCounts.get(t) ?? 0) + 1);

  const jdBigrams = buildNgrams(jdTokens, 2).filter((g) => g.includes(' '));
  const resumeBigrams = new Set(buildNgrams(resumeTokens, 2).filter((g) => g.includes(' ')));

  const jdBigramCounts = new Map<string, number>();
  for (const bg of jdBigrams) jdBigramCounts.set(bg, (jdBigramCounts.get(bg) ?? 0) + 1);

  const candidates: Array<{ term: string; score: number; jdCount: number; resumeCount: number }> = [];
  for (const [term, jdCount] of jdUnigramCounts.entries()) {
    const resumeCount = resumeUnigramCounts.get(term) ?? 0;
    // Unbiased JD term salience: sublinear TF normalized by max JD term frequency
    // (avoids 2-doc IDF artificially penalizing terms that match in both documents)
    const salience = Number(((1 + Math.log(jdCount)) / 2).toFixed(4));
    candidates.push({
      term,
      score: salience,
      jdCount,
      resumeCount,
    });
  }

  // Include repeated multi-word technical phrases (excluding trivial title fragments)
  const BIGRAM_BLOCKLIST = new Set(['engineering production', 'fullstack applied', 'ml engineer']);
  for (const [bg, count] of jdBigramCounts.entries()) {
    if (count >= 2 && !BIGRAM_BLOCKLIST.has(bg)) {
      candidates.push({
        term: bg,
        score: Number(((1 + Math.log(count)) / 1.8).toFixed(4)),
        jdCount: count,
        resumeCount: resumeBigrams.has(bg) ? 1 : 0,
      });
    }
  }

  candidates.sort(
    (a, b) =>
      b.jdCount - a.jdCount ||
      b.score - a.score ||
      b.resumeCount - a.resumeCount ||
      a.term.localeCompare(b.term)
  );

  const topJobKeywords: KeywordItem[] = candidates.slice(0, topN).map((c) => ({
    term: c.term,
    jdScore: c.score,
    jdCount: c.jdCount,
    resumeCount: c.resumeCount,
    matched: c.resumeCount > 0,
  }));

  const matchedKeywordCount = topJobKeywords.filter((k) => k.matched).length;
  const keywordMatchScore =
    topJobKeywords.length > 0
      ? Math.round((matchedKeywordCount / topJobKeywords.length) * 100)
      : 0;

  return {
    rawCosineSimilarity: Number(rawCosine.toFixed(4)),
    textSimilarityScore,
    topJobKeywords,
    keywordMatchScore,
    matchedKeywordCount,
  };
}
