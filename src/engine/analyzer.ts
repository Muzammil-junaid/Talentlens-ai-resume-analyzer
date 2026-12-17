import { extractResumeText } from './extractor.ts';
import { runAnalysisPipeline } from './pipeline.ts';
import { validateJobDescription, validateUploadedFile } from './validation.ts';
import type { AnalysisResponse } from '../types/analysis.ts';

export { runAnalysisPipeline };

export async function analyzeResumeDocument(params: {
  file: {
    originalname: string;
    mimetype?: string;
    size: number;
    buffer: Buffer;
  };
  jobDescription: string;
}): Promise<AnalysisResponse> {
  const { filename, extension } = validateUploadedFile(params.file);
  const cleanJd = validateJobDescription(params.jobDescription);
  const extracted = await extractResumeText(params.file.buffer, extension);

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
  });
}
