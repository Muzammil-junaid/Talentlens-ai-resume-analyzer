import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { analyzeResumeDocument, runAnalysisPipeline } from './src/engine/analyzer.ts';
import { extractResumeText } from './src/engine/extractor.ts';
import { SAMPLE_DATASET } from './src/engine/samples.ts';
import {
  MAX_FILE_SIZE_BYTES,
  ValidationError,
  validateJobDescription,
  validateUploadedFile,
} from './src/engine/validation.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Security headers suitable for AI Studio iframe + API safety
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

// Transient in-memory upload storage only; resumes are never written to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TalentLens API',
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    supportedFormats: ['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png'],
  });
});

app.get('/api/samples', (_req, res) => {
  res.json(SAMPLE_DATASET);
});

app.post('/api/extract', upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('No resume file uploaded. Please attach a PDF, DOCX, or TXT file.');
    }

    const { filename, extension } = validateUploadedFile(req.file);
    const extracted = await extractResumeText(req.file.buffer, extension);

    res.json({
      filename,
      extension,
      sizeBytes: req.file.size,
      pageCount: extracted.pageCount,
      extractionMethod: extracted.extractionMethod,
      characterCount: extracted.text.length,
      textPreview: extracted.text.slice(0, 4000),
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/analyze', upload.single('resume'), async (req, res, next) => {
  try {
    const jobDescription = req.body?.jobDescription;

    if (req.file) {
      const result = await analyzeResumeDocument({
        file: req.file,
        jobDescription,
      });
      res.json(result);
      return;
    }

    // Optional plain-text resume payload (e.g., when running the built-in sample dataset)
    if (typeof req.body?.resumeText === 'string' && req.body.resumeText.trim().length > 0) {
      const cleanJd = validateJobDescription(jobDescription);
      const rawName =
        typeof req.body.resumeFilename === 'string' && req.body.resumeFilename.trim()
          ? req.body.resumeFilename.trim()
          : 'sample_resume.txt';
      const resumeText = req.body.resumeText;

      if (resumeText.trim().length < 60) {
        throw new ValidationError('Resume text is too short to perform a meaningful analysis.');
      }

      const result = runAnalysisPipeline({
        resumeText,
        jobDescription: cleanJd,
        documentMeta: {
          filename: rawName.slice(0, 120),
          extension: 'txt',
          sizeBytes: Buffer.byteLength(resumeText, 'utf8'),
          pageCount: null,
        },
      });
      res.json(result);
      return;
    }

    throw new ValidationError('Please upload a resume file (PDF, DOCX, TXT, JPG, or PNG) to analyze.');
  } catch (err) {
    next(err);
  }
});

// Explicit 404 JSON handler so unmatched /api/* routes never fall through to HTML SPA pages
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized API error handler (never leaks stack traces or resume PII)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'File exceeds the 5 MB upload limit.' });
      return;
    }
    res.status(400).json({ error: `File upload error: ${err.message}` });
    return;
  }

  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  console.error('Unhandled API error:', err instanceof Error ? err.name : 'UnknownError');
  res.status(500).json({ error: 'An unexpected processing error occurred. Please try again.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalentLens server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
