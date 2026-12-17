import { GoogleGenAI } from '@google/genai';
import mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';
import { extractText as extractPdfText } from 'unpdf';
import { normalizeWhitespace } from './nlp.ts';
import { MIN_EXTRACTED_TEXT_CHARS, ValidationError } from './validation.ts';
import type { SupportedExtension } from '../types/analysis.ts';

export interface ExtractionOutput {
  text: string;
  pageCount: number | null;
  extractionMethod: 'text-parser' | 'vision-ocr' | 'tesseract-ocr';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function extractImageWithGeminiVision(
  buffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png'
): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new ValidationError('Vision OCR client is not configured.', 500);
  }

  const prompt =
    'Transcribe ALL readable text from this resume image accurately and completely in reading order. ' +
    'Preserve section headings (such as Summary, Experience, Skills, Education), bullet points with a leading "• ", ' +
    'job titles, dates, numeric metrics, and exact technical terms (e.g., C++, Node.js, PostgreSQL, Scikit-learn, CI/CD). ' +
    'Output ONLY the raw transcribed plain text without markdown code fences, commentary, or invented text. ' +
    'If the image contains no readable resume or document text, output exactly: NO_READABLE_TEXT';

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: [
      {
        type: 'image',
        mime_type: mimeType,
        data: buffer.toString('base64'),
      },
      {
        type: 'text',
        text: prompt,
      },
    ],
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
  });

  const text = (interaction.output_text ?? '').trim();
  if (!text || text === 'NO_READABLE_TEXT') {
    throw new ValidationError(
      'No readable resume text could be detected in this image. Please upload a clearer, high-resolution JPG or PNG resume.'
    );
  }
  return text;
}

async function extractImageWithTesseract(buffer: Buffer): Promise<string> {
  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(buffer);
    return result.data.text || '';
  } finally {
    await worker.terminate();
  }
}

export async function extractResumeText(
  buffer: Buffer,
  extension: SupportedExtension
): Promise<ExtractionOutput> {
  let rawText = '';
  let pageCount: number | null = null;
  let extractionMethod: ExtractionOutput['extractionMethod'] = 'text-parser';

  try {
    if (extension === 'txt') {
      rawText = buffer.toString('utf8');
    } else if (extension === 'docx') {
      const result = await mammoth.extractRawText({ buffer });
      rawText = result.value || '';
    } else if (extension === 'pdf') {
      const pdfResult = await extractPdfText(new Uint8Array(buffer), { mergePages: true });
      rawText = pdfResult.text || '';
      pageCount = pdfResult.totalPages || null;
    } else if (extension === 'jpg' || extension === 'jpeg' || extension === 'png') {
      const mimeType: 'image/jpeg' | 'image/png' =
        extension === 'png' ? 'image/png' : 'image/jpeg';
      const hasGeminiKey = Boolean(getGeminiClient());
      if (hasGeminiKey) {
        extractionMethod = 'vision-ocr';
        rawText = await extractImageWithGeminiVision(buffer, mimeType);
      } else {
        extractionMethod = 'tesseract-ocr';
        rawText = await extractImageWithTesseract(buffer);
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

  return {
    text: normalized,
    pageCount,
    extractionMethod,
  };
}
