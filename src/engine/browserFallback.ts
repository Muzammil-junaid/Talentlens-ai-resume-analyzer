import mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';
import { extractText as extractPdfText } from 'unpdf';
import { normalizeWhitespace } from './nlp.ts';
import { runAnalysisPipeline } from './pipeline.ts';
import {
  MIN_EXTRACTED_TEXT_CHARS,
  ValidationError,
  validateJobDescription,
  validateUploadedFile,
} from './validation.ts';
import type { AnalysisResponse, SupportedExtension } from '../types/analysis.ts';

async function extractFileInBrowser(
  file: File,
  extension: SupportedExtension,
  bytes: Uint8Array
): Promise<{
  text: string;
  pageCount: number | null;
  extractionMethod: 'text-parser' | 'tesseract-ocr';
}> {
  let rawText = '';
  let pageCount: number | null = null;
  let extractionMethod: 'text-parser' | 'tesseract-ocr' = 'text-parser';

  try {
    if (extension === 'txt') {
      rawText = await file.text();
    } else if (extension === 'docx') {
      const arrayBuffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const result = await mammoth.extractRawText({ arrayBuffer });
      rawText = result.value || '';
    } else if (extension === 'pdf') {
      const pdfResult = await extractPdfText(bytes, { mergePages: true });
      rawText = pdfResult.text || '';
      pageCount = pdfResult.totalPages || null;
    } else if (extension === 'jpg' || extension === 'jpeg' || extension === 'png') {
      extractionMethod = 'tesseract-ocr';
      const worker = await createWorker('eng');
      try {
        const result = await worker.recognize(file);
        rawText = result.data.text || '';
      } finally {
        await worker.terminate();
      }
      pageCount = 1;
    }
  } catch (err) {
    if (err instanceof ValidationError) {
      throw err;
    }
    const detail = err instanceof Error ? err.message : 'Unable to parse document';
    throw new ValidationError(
      `Failed to read ${extension.toUpperCase()} document (${detail}). Please ensure the file is clear, unencrypted, and not corrupted.`
    );
  }

  const normalized = normalizeWhitespace(rawText);
  if (normalized.length < MIN_EXTRACTED_TEXT_CHARS) {
    if (extension === 'pdf') {
      throw new ValidationError(
        'No readable text could be extracted from this PDF. If it is a scanned image PDF, export it as a JPG/PNG or text-selectable PDF.'
      );
    }
    if (extension === 'jpg' || extension === 'jpeg' || extension === 'png') {
      throw new ValidationError(
        'Too little readable text could be extracted from this image. Please upload a sharper, well-lit JPG or PNG of your resume.'
      );
    }
    throw new ValidationError(
      'The uploaded document appears empty or contains too little readable text to analyze.'
    );
  }

  return { text: normalized, pageCount, extractionMethod };
}

export async function analyzeInBrowser(params: {
  file: File | null;
  sampleResumeText: string | null;
  sampleResumeFilename: string | null;
  jobDescription: string;
}): Promise<AnalysisResponse> {
  const cleanJd = validateJobDescription(params.jobDescription);

  if (params.file) {
    const arrayBuffer = await params.file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const { filename, extension } = validateUploadedFile({
      originalname: params.file.name,
      mimetype: params.file.type,
      size: params.file.size,
      buffer: bytes,
    });
    const extracted = await extractFileInBrowser(params.file, extension, bytes);

    return runAnalysisPipeline({
      resumeText: extracted.text,
      jobDescription: cleanJd,
      documentMeta: {
        filename,
        extension,
        sizeBytes: params.file.size,
        pageCount: extracted.pageCount,
        extractionMethod: extracted.extractionMethod,
      },
      privacyNotice:
        'Processed locally in your browser memory. Your resume file and extracted text never leave your device.',
    });
  }

  if (params.sampleResumeText && params.sampleResumeText.trim().length >= MIN_EXTRACTED_TEXT_CHARS) {
    return runAnalysisPipeline({
      resumeText: params.sampleResumeText,
      jobDescription: cleanJd,
      documentMeta: {
        filename: (params.sampleResumeFilename || 'sample_resume.txt').slice(0, 120),
        extension: 'txt',
        sizeBytes: new Blob([params.sampleResumeText]).size,
        pageCount: null,
        extractionMethod: 'text-parser',
      },
      privacyNotice:
        'Processed locally in your browser memory. Your resume file and extracted text never leave your device.',
    });
  }

  throw new ValidationError('Please upload a resume file (PDF, DOCX, TXT, JPG, or PNG) to analyze.');
}
