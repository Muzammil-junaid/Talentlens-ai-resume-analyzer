import type { SupportedExtension } from '../types/analysis.ts';

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_EXTRACTED_TEXT_CHARS = 60;
export const MIN_JD_WORDS = 60;
export const MIN_JD_CHARS = 60;
export const MAX_JD_CHARS = 30_000;

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

const ALLOWED_EXTENSIONS = new Set<SupportedExtension>([
  'pdf',
  'docx',
  'txt',
  'jpg',
  'jpeg',
  'png',
]);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/octet-stream', // some browsers send generic octet-stream for .docx or .txt
]);

export class ValidationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = statusCode;
  }
}

function getBasename(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || '';
}

function getExtension(filename: string): string {
  const base = getBasename(filename);
  const lastDot = base.lastIndexOf('.');
  if (lastDot <= 0) return '';
  return base.slice(lastDot + 1).toLowerCase();
}

export function sanitizeFilename(rawName: string): string {
  const base = getBasename(rawName || 'resume.txt').replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_');
  return base.slice(0, 120) || 'resume.txt';
}

export function detectExtension(filename: string): SupportedExtension {
  const ext = getExtension(filename);
  if (!ALLOWED_EXTENSIONS.has(ext as SupportedExtension)) {
    throw new ValidationError(
      `Unsupported file format ".${ext || 'unknown'}". Please upload a PDF, DOCX, TXT, JPG, or PNG file.`
    );
  }
  return ext as SupportedExtension;
}

export function validateMagicBytes(bytes: Uint8Array, extension: SupportedExtension): void {
  if (!bytes || bytes.length === 0) {
    throw new ValidationError('The uploaded file is empty (0 bytes). Please select a valid resume.');
  }

  if (bytes.length > MAX_FILE_SIZE_BYTES) {
    throw new ValidationError('File exceeds the 5 MB upload limit. Please upload a smaller resume.');
  }

  if (extension === 'pdf') {
    const isPdf =
      bytes.length >= 5 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46 && // F
      bytes[4] === 0x2d; // -
    if (!isPdf) {
      throw new ValidationError(
        'Invalid PDF file signature. The file appears corrupted or does not match a valid PDF.'
      );
    }
    return;
  }

  if (extension === 'docx') {
    // DOCX files are ZIP archives starting with PK\x03\x04 (or empty ZIP PK\x05\x06)
    const isZip =
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      (bytes[2] === 0x03 || bytes[2] === 0x05);
    if (!isZip) {
      throw new ValidationError(
        'Invalid DOCX file signature. Ensure the file is a valid Word (.docx) document, not a legacy .doc or renamed file.'
      );
    }
    return;
  }

  if (extension === 'jpg' || extension === 'jpeg') {
    const isJpeg =
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff;
    if (!isJpeg) {
      throw new ValidationError(
        'Invalid JPEG file signature. The file does not match a valid JPG/JPEG image.'
      );
    }
    return;
  }

  if (extension === 'png') {
    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;
    if (!isPng) {
      throw new ValidationError(
        'Invalid PNG file signature. The file does not match a valid PNG image.'
      );
    }
    return;
  }

  if (extension === 'txt') {
    // Reject binary payloads masquerading as .txt (null bytes or high control char ratio)
    const sample = bytes.subarray(0, Math.min(bytes.length, 4096));
    let suspiciousCount = 0;
    for (let i = 0; i < sample.length; i += 1) {
      const byte = sample[i];
      if (byte === 0) {
        throw new ValidationError('Binary content detected in .txt file. Please upload plain UTF-8 text.');
      }
      if (byte < 0x09 || (byte > 0x0d && byte < 0x20)) {
        suspiciousCount += 1;
      }
    }
    if (suspiciousCount / sample.length > 0.05) {
      throw new ValidationError('The .txt file contains unreadable binary characters.');
    }
  }
}

export function validateUploadedFile(params: {
  originalname: string;
  mimetype?: string;
  size: number;
  buffer: Uint8Array;
}): { filename: string; extension: SupportedExtension } {
  const filename = sanitizeFilename(params.originalname);
  const extension = detectExtension(filename);

  if (params.size > MAX_FILE_SIZE_BYTES || params.buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new ValidationError('File exceeds the 5 MB upload limit.');
  }

  if (params.mimetype && !ALLOWED_MIME_TYPES.has(params.mimetype)) {
    const isAllowedImageMime =
      (extension === 'jpg' || extension === 'jpeg' || extension === 'png') &&
      params.mimetype.startsWith('image/');
    if (!isAllowedImageMime) {
      if (
        params.mimetype.startsWith('image/') ||
        params.mimetype.startsWith('video/') ||
        params.mimetype.includes('javascript') ||
        params.mimetype.includes('x-msdownload')
      ) {
        throw new ValidationError(`Rejected unsafe or unsupported MIME type: ${params.mimetype}`);
      }
    }
  }

  validateMagicBytes(params.buffer, extension);
  return { filename, extension };
}

export function validateJobDescription(jdText: unknown): string {
  if (typeof jdText !== 'string') {
    throw new ValidationError('Job description must be provided as text.');
  }
  const trimmed = jdText.trim();
  const wordCount = countWords(trimmed);
  if (wordCount < MIN_JD_WORDS) {
    throw new ValidationError(
      `Job description must contain at least ${MIN_JD_WORDS} words (currently ${wordCount} word${wordCount === 1 ? '' : 's'}). Please paste the full job description so the analyzer can extract meaningful requirements.`
    );
  }
  if (trimmed.length > MAX_JD_CHARS) {
    throw new ValidationError(
      `Job description exceeds maximum length of ${MAX_JD_CHARS.toLocaleString()} characters.`
    );
  }
  return trimmed;
}
