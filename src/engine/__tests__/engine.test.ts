import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeResumeDocument, runAnalysisPipeline } from '../analyzer.ts';
import { extractResumeText } from '../extractor.ts';
import { analyzeResumeStructure, tokenize } from '../nlp.ts';
import { SAMPLE_DATASET } from '../samples.ts';
import { computeScores } from '../scoring.ts';
import { analyzeTfidfAndKeywords, computeTfidfVectors, cosineSimilarity } from '../similarity.ts';
import { compareSkills, extractSkillsFromText } from '../skills.ts';
import {
  ValidationError,
  countWords,
  sanitizeFilename,
  validateJobDescription,
  validateUploadedFile,
} from '../validation.ts';

test('validation rejects unsupported file extensions and forged magic bytes', () => {
  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'malware.exe',
        size: 128,
        buffer: Buffer.from('MZ...'),
      }),
    ValidationError
  );

  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'fake.pdf',
        size: 64,
        buffer: Buffer.from('This is plain text pretending to be PDF'),
      }),
    ValidationError
  );

  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'fake.docx',
        size: 64,
        buffer: Buffer.from('Not a zip archive'),
      }),
    ValidationError
  );

  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'fake.png',
        mimetype: 'image/png',
        size: 64,
        buffer: Buffer.from('Not a valid PNG image'),
      }),
    ValidationError
  );

  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'fake.jpg',
        mimetype: 'image/jpeg',
        size: 64,
        buffer: Buffer.from('Not a valid JPEG image'),
      }),
    ValidationError
  );

  const validPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  const validPng = validateUploadedFile({
    originalname: 'resume_scan.png',
    mimetype: 'image/png',
    size: validPngHeader.length,
    buffer: validPngHeader,
  });
  assert.equal(validPng.extension, 'png');

  const validJpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const validJpg = validateUploadedFile({
    originalname: 'resume_photo.jpg',
    mimetype: 'image/jpeg',
    size: validJpgHeader.length,
    buffer: validJpgHeader,
  });
  assert.equal(validJpg.extension, 'jpg');

  assert.throws(
    () =>
      validateUploadedFile({
        originalname: 'empty.txt',
        size: 0,
        buffer: Buffer.alloc(0),
      }),
    ValidationError
  );
});

test('validation sanitizes path traversal filenames and enforces 60-word JD minimum', () => {
  const sanitized = sanitizeFilename('../../etc/passwd<script>.txt');
  assert.equal(sanitized.includes('..'), false);
  assert.equal(sanitized.includes('/'), false);

  assert.throws(() => validateJobDescription('too short'), ValidationError);

  const nineteenWordJd =
    'Senior Full-Stack Engineer needed with Python FastAPI React TypeScript PostgreSQL Docker Kubernetes AWS and CI/CD experience for enterprise SaaS.';
  assert.ok(nineteenWordJd.length > 60);
  assert.ok(countWords(nineteenWordJd) < 60);
  assert.throws(() => validateJobDescription(nineteenWordJd), ValidationError);

  const validJd = validateJobDescription(SAMPLE_DATASET.jobDescription);
  assert.ok(countWords(validJd) >= 60);
});

test('text extractor reads UTF-8 TXT resumes and rejects empty content', async () => {
  const buf = Buffer.from(SAMPLE_DATASET.resumeText, 'utf8');
  const extracted = await extractResumeText(buf, 'txt');
  assert.ok(extracted.text.includes('ALEX RIVERA'));
  assert.equal(extracted.pageCount, null);

  await assert.rejects(
    () => extractResumeText(Buffer.from('Too short', 'utf8'), 'txt'),
    ValidationError
  );
});

test('skill extractor normalizes aliases and special tech symbols', () => {
  const text =
    'Built RESTful APIs with Python3, FastAPI, Node.js, Postgres, C++, and CI/CD via GitHub Actions.';
  const skills = extractSkillsFromText(text);

  assert.ok(skills.has('Python'));
  assert.ok(skills.has('FastAPI'));
  assert.ok(skills.has('Node.js'));
  assert.ok(skills.has('PostgreSQL'));
  assert.ok(skills.has('C++'));
  assert.ok(skills.has('CI/CD'));
  assert.ok(skills.has('REST APIs'));
});

test('TF-IDF cosine similarity returns 1.0 for identical docs and 0.0 for disjoint docs', () => {
  const docTokens = tokenize('Python FastAPI PostgreSQL Docker machine learning pipeline', true);
  const { vecA, vecB } = computeTfidfVectors(docTokens, docTokens);
  const identical = cosineSimilarity(vecA, vecB);
  assert.ok(Math.abs(identical - 1.0) < 1e-6);

  const otherTokens = tokenize('Accounting payroll tax audit ledger compliance', true);
  const disjointVecs = computeTfidfVectors(docTokens, otherTokens);
  const disjoint = cosineSimilarity(disjointVecs.vecA, disjointVecs.vecB);
  assert.equal(disjoint, 0);
});

test('scoring engine computes transparent weighted composite scores', () => {
  const comparison = compareSkills(SAMPLE_DATASET.resumeText, SAMPLE_DATASET.jobDescription);
  const similarity = analyzeTfidfAndKeywords(
    SAMPLE_DATASET.resumeText,
    SAMPLE_DATASET.jobDescription
  );

  const scores = computeScores({
    matchedSkills: comparison.matched,
    missingSkills: comparison.missing,
    keywordMatchScore: similarity.keywordMatchScore,
    matchedKeywords: similarity.matchedKeywordCount,
    totalTrackedKeywords: similarity.topJobKeywords.length,
    textSimilarityScore: similarity.textSimilarityScore,
    rawCosineSimilarity: similarity.rawCosineSimilarity,
  });

  assert.ok(scores.overallMatch.value > 50 && scores.overallMatch.value <= 100);
  assert.ok(scores.skillsMatch.value > 60);
  assert.ok(scores.rawCosineSimilarity > 0.1);
  assert.ok(scores.overallMatch.formula.includes('0.45'));
});

test('full pipeline produces complete diagnostics, missing skills, and truthful recommendations', async () => {
  const result = await analyzeResumeDocument({
    file: {
      originalname: SAMPLE_DATASET.resumeFilename,
      mimetype: 'text/plain',
      size: Buffer.byteLength(SAMPLE_DATASET.resumeText, 'utf8'),
      buffer: Buffer.from(SAMPLE_DATASET.resumeText, 'utf8'),
    },
    jobDescription: SAMPLE_DATASET.jobDescription,
  });

  assert.equal(result.document.filename, SAMPLE_DATASET.resumeFilename);
  assert.ok(result.skills.matched.some((s) => s.name === 'FastAPI'));
  assert.ok(result.skills.missing.some((s) => s.name === 'Kubernetes' || s.name === 'AWS'));
  assert.ok(result.diagnostics.detectedSections.includes('Experience'));
  assert.ok(result.diagnostics.quantificationRate > 0);
  assert.ok(result.recommendations.length > 0);
  assert.ok(
    result.recommendations.some((r) => r.description.toLowerCase().includes('never fabricate'))
  );
});

test('pipeline detects weak quantification and missing sections on sparse resume', () => {
  const sparseResume = `
    Jordan Lee
    Worked at Acme Corp doing backend tasks. Wrote code and helped teammates with server fixes.
    Also worked on database migrations and attended daily meetings for software delivery.
  `;
  const structure = analyzeResumeStructure(sparseResume, SAMPLE_DATASET.jobDescription);
  assert.ok(structure.missingSections.includes('Experience'));
  assert.equal(structure.quantificationRate, 0);

  const result = runAnalysisPipeline({
    resumeText: sparseResume,
    jobDescription: SAMPLE_DATASET.jobDescription,
    documentMeta: {
      filename: 'sparse.txt',
      extension: 'txt',
      sizeBytes: sparseResume.length,
      pageCount: null,
    },
  });

  assert.ok(result.scores.overallMatch.value < 40);
  assert.ok(result.weakAreas.length >= 2);
});
