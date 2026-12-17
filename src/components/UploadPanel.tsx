import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { formatBytes } from '../utils/formatters';

interface UploadPanelProps {
  selectedFile: File | null;
  sampleResumeText: string | null;
  sampleResumeFilename: string | null;
  jobDescription: string;
  isAnalyzing: boolean;
  errorMessage: string | null;
  successBanner: string | null;
  onSelectFile: (file: File) => void;
  onClearResume: () => void;
  onChangeJobDescription: (value: string) => void;
  onSubmitAnalysis: () => void;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png']);

export function UploadPanel({
  selectedFile,
  sampleResumeText,
  sampleResumeFilename,
  jobDescription,
  isAnalyzing,
  errorMessage,
  successBanner,
  onSelectFile,
  onClearResume,
  onChangeJobDescription,
  onSubmitAnalysis,
}: UploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localFileError, setLocalFileError] = useState<string | null>(null);
  const [showSamplePreview, setShowSamplePreview] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setImagePreviewUrl(null);
      return;
    }
    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
      const objectUrl = URL.createObjectURL(selectedFile);
      setImagePreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setImagePreviewUrl(null);
  }, [selectedFile]);

  const validateAndPickFile = (file: File) => {
    setLocalFileError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setLocalFileError(
        `Unsupported file format ".${ext || 'unknown'}". Please upload a PDF, DOCX, TXT, JPG, or PNG file.`
      );
      return;
    }
    if (file.size === 0) {
      setLocalFileError('The selected file is empty (0 bytes). Please choose a readable resume.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalFileError('File exceeds the 5 MB upload limit. Please select a smaller file.');
      return;
    }
    onSelectFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndPickFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndPickFile(file);
    }
  };

  const activeResumeName = selectedFile
    ? selectedFile.name
    : sampleResumeText
      ? sampleResumeFilename || 'sample_resume.txt'
      : null;

  const activeExt = selectedFile
    ? selectedFile.name.split('.').pop()?.toUpperCase() || ''
    : sampleResumeText
      ? 'TXT'
      : '';

  const isImageUpload = activeExt === 'JPG' || activeExt === 'JPEG' || activeExt === 'PNG';

  const activeResumeMeta = selectedFile
    ? `${activeExt} · ${formatBytes(selectedFile.size)}${isImageUpload ? ' · Vision OCR enabled' : ''}`
    : sampleResumeText
      ? `TXT · ${formatBytes(new Blob([sampleResumeText]).size)} · Built-in sample`
      : null;

  const jdWordCount = jobDescription.trim() ? jobDescription.trim().split(/\s+/).length : 0;
  const activeError = localFileError || errorMessage;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 text-balance">
          Analyze Resume Compatibility
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
          Upload a PDF, DOCX, TXT, JPG, or PNG resume and paste the target job description. TalentLens extracts document or image text, computes TF-IDF cosine similarity, and maps authentic skill gaps.
        </p>
      </div>

      {activeError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{activeError}</span>
        </div>
      )}

      {successBanner && !activeError && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Resume Upload */}
        <section className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                1. Resume Document or Image
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                PDF, DOCX, TXT, JPG, or PNG · Max 5 MB
              </p>
            </div>
            {activeResumeName && (
              <button
                type="button"
                onClick={onClearResume}
                aria-label="Remove selected resume"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-rose-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            id="resume-file-input"
            type="file"
            accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/jpeg,image/png"
            onChange={handleFileChange}
            className="sr-only"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`mt-5 flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition-colors ${
              isDragging
                ? 'border-teal-600 bg-teal-50/70'
                : activeResumeName
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
            }`}
          >
            {activeResumeName ? (
              <div className="space-y-3 w-full max-w-sm">
                {imagePreviewUrl ? (
                  <div className="mx-auto w-28 h-36 overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <img
                      src={imagePreviewUrl}
                      alt={`Preview of ${activeResumeName}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    {isImageUpload ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900 break-all">
                    {activeResumeName}
                  </p>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    {activeResumeMeta}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    Replace File
                  </button>
                  {sampleResumeText && !selectedFile && (
                    <button
                      type="button"
                      onClick={() => setShowSamplePreview((prev) => !prev)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                    >
                      {showSamplePreview ? 'Hide Text' : 'Preview Sample'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-w-xs">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900">
                    Drag and drop your resume here
                  </p>
                  <p className="text-xs text-slate-500">
                    Supports PDF, DOCX, TXT, JPG, and PNG files
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  Browse Files
                </button>
              </div>
            )}
          </div>

          {showSamplePreview && sampleResumeText && !selectedFile && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-2">Sample Resume Text</p>
              <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap text-xs text-slate-700 font-mono-tabular leading-relaxed bg-slate-50 border border-slate-200 p-3 rounded-lg">
                {sampleResumeText}
              </pre>
            </div>
          )}
        </section>

        {/* Right: Job Description */}
        <section className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <label
                htmlFor="job-description-input"
                className="font-display text-base font-semibold text-slate-900 block"
              >
                2. Target Job Description
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste full requirements and responsibilities for TF-IDF matching
              </p>
            </div>
            <span
              className={`text-xs font-mono-tabular whitespace-nowrap shrink-0 ${
                jdWordCount > 0 && jdWordCount < 60
                  ? 'text-amber-700 font-medium'
                  : jdWordCount >= 60
                    ? 'text-teal-700 font-medium'
                    : 'text-slate-500'
              }`}
            >
              {jdWordCount} / 60+ words · {jobDescription.length} chars
            </span>
          </div>

          <div className="mt-5 flex-1 flex flex-col">
            <textarea
              id="job-description-input"
              value={jobDescription}
              onChange={(e) => onChangeJobDescription(e.target.value)}
              placeholder="Paste the job description here (role overview, required technical skills, experience expectations, and preferred qualifications)..."
              rows={11}
              className="w-full flex-1 rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 resize-y leading-relaxed"
            />
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-slate-500">
              {jdWordCount > 0 && jdWordCount < 60 ? (
                <span className="text-amber-700 font-medium">
                  Min 60 words required ({60 - jdWordCount} more needed)
                </span>
              ) : (
                <span>Min 60 words required</span>
              )}{' '}
              · Processed in volatile memory only
            </p>
            <button
              type="button"
              onClick={onSubmitAnalysis}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Extracting & Analyzing...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Analyze Compatibility</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
