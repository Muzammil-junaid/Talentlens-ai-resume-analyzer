import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { MethodologyView } from './components/MethodologyView';
import { RecommendationsView } from './components/RecommendationsView';
import { ScoreOverview } from './components/ScoreOverview';
import { Sidebar, type DashboardTab } from './components/Sidebar';
import { SkillsKeywordsView } from './components/SkillsKeywordsView';
import { TopBar } from './components/TopBar';
import { UploadPanel } from './components/UploadPanel';
import { SAMPLE_DATASET } from './engine/samples.ts';
import type { AnalysisResponse, SampleDataset } from './types/analysis';

const MIN_JD_WORDS = 60;

class HtmlApiFallbackError extends Error {
  constructor() {
    super('API endpoint returned an HTML SPA page.');
    this.name = 'HtmlApiFallbackError';
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    throw new Error(`Server returned an empty response (HTTP ${response.status}).`);
  }

  if (trimmed.startsWith('<!') || trimmed.toLowerCase().startsWith('<html')) {
    throw new HtmlApiFallbackError();
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(
      `Server returned an unreadable non-JSON response (HTTP ${response.status}). Please try again.`
    );
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('workspace');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sampleResumeText, setSampleResumeText] = useState<string | null>(null);
  const [sampleResumeFilename, setSampleResumeFilename] = useState<string | null>(null);
  const [jobDescription, setJobDescription] = useState('');

  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(null);

  const handleSelectFile = (file: File) => {
    setSelectedFile(file);
    setSampleResumeText(null);
    setSampleResumeFilename(null);
    setErrorMessage(null);
    setSuccessBanner(`Ready to analyze "${file.name}".`);
  };

  const handleClearResume = () => {
    setSelectedFile(null);
    setSampleResumeText(null);
    setSampleResumeFilename(null);
    setSuccessBanner(null);
  };

  const handleChangeJobDescription = (value: string) => {
    setJobDescription(value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const applySampleDataset = (sample: SampleDataset) => {
    setSelectedFile(null);
    setSampleResumeText(sample.resumeText);
    setSampleResumeFilename(sample.resumeFilename);
    setJobDescription(sample.jobDescription);
    setActiveTab('workspace');
    setSuccessBanner(
      `Loaded sample resume (${sample.resumeFilename}) and "${sample.jobTitle}" job description.`
    );
  };

  const handleLoadSample = async () => {
    setIsLoadingSample(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/samples');
      const payload = await parseJsonResponse<SampleDataset & { error?: string }>(response);
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not load sample dataset.');
      }
      applySampleDataset(payload);
    } catch (err) {
      if (err instanceof HtmlApiFallbackError) {
        applySampleDataset(SAMPLE_DATASET);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to load sample resume and job description.'
        );
      }
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleSubmitAnalysis = async () => {
    setErrorMessage(null);
    setSuccessBanner(null);

    if (!selectedFile && !sampleResumeText) {
      setErrorMessage(
        'Please upload a PDF, DOCX, TXT, JPG, or PNG resume (or click Load Sample) before analyzing.'
      );
      return;
    }

    const jdWordCount = countWords(jobDescription);
    if (jdWordCount < MIN_JD_WORDS) {
      setErrorMessage(
        `Job description must contain at least ${MIN_JD_WORDS} words before analysis can run (currently ${jdWordCount} word${jdWordCount === 1 ? '' : 's'}).`
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      let response: Response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('resume', selectedFile);
        formData.append('jobDescription', jobDescription);
        response = await fetch('/api/analyze', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText: sampleResumeText,
            resumeFilename: sampleResumeFilename,
            jobDescription,
          }),
        });
      }

      const payload = await parseJsonResponse<AnalysisResponse & { error?: string }>(response);
      if (!response.ok) {
        throw new Error(payload?.error || 'Analysis failed. Please verify your inputs.');
      }

      setAnalysisResult(payload);
      setActiveTab('overview');
    } catch (err) {
      if (err instanceof HtmlApiFallbackError) {
        try {
          const { analyzeInBrowser } = await import('./engine/browserFallback.ts');
          const localResult = await analyzeInBrowser({
            file: selectedFile,
            sampleResumeText,
            sampleResumeFilename,
            jobDescription,
          });
          setAnalysisResult(localResult);
          setActiveTab('overview');
          return;
        } catch (fallbackErr) {
          setErrorMessage(
            fallbackErr instanceof Error
              ? fallbackErr.message
              : 'Unable to complete resume analysis.'
          );
          return;
        }
      }

      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete resume analysis.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setSampleResumeText(null);
    setSampleResumeFilename(null);
    setJobDescription('');
    setAnalysisResult(null);
    setErrorMessage(null);
    setSuccessBanner(null);
    setActiveTab('workspace');
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasResults={Boolean(analysisResult)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeTab={activeTab}
          hasResults={Boolean(analysisResult)}
          isLoadingSample={isLoadingSample}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLoadSample={handleLoadSample}
          onReset={handleReset}
        />

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          {isAnalyzing ? (
            <div
              aria-busy="true"
              aria-live="polite"
              className="space-y-6"
              data-testid="analysis-loading-skeleton"
            >
              <div className="rounded-xl border border-teal-200 bg-white p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {/\.(jpg|jpeg|png)$/i.test(selectedFile?.name || '')
                        ? 'Extracting Image Text & Analyzing Compatibility...'
                        : 'Analyzing Resume Compatibility...'}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {/\.(jpg|jpeg|png)$/i.test(selectedFile?.name || '')
                        ? `Running OCR text extraction on ${selectedFile?.name}, vectorizing terms with TF-IDF, and scoring skill alignment.`
                        : `Parsing ${selectedFile?.name || sampleResumeFilename || 'your resume'}, computing TF-IDF cosine similarity, and mapping skill gaps.`}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-teal-600" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 font-medium text-teal-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-600 animate-ping" />
                      1. Extracting document text
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      2. TF-IDF &amp; skill comparison
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      3. Building score dashboard
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-36 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between"
                  >
                    <div className="h-3.5 w-28 rounded bg-slate-200" />
                    <div className="h-8 w-20 rounded bg-slate-200" />
                    <div className="h-2.5 w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
                <div className="lg:col-span-4 h-72 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                  <div className="h-4 w-36 rounded bg-slate-200" />
                  <div className="h-44 w-full rounded-lg bg-slate-100" />
                </div>
                <div className="lg:col-span-8 h-72 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-44 w-full rounded-lg bg-slate-100" />
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'workspace' && (
                <UploadPanel
                  selectedFile={selectedFile}
                  sampleResumeText={sampleResumeText}
                  sampleResumeFilename={sampleResumeFilename}
                  jobDescription={jobDescription}
                  isAnalyzing={isAnalyzing}
                  errorMessage={errorMessage}
                  successBanner={successBanner}
                  onSelectFile={handleSelectFile}
                  onClearResume={handleClearResume}
                  onChangeJobDescription={handleChangeJobDescription}
                  onSubmitAnalysis={handleSubmitAnalysis}
                />
              )}

              {activeTab === 'overview' && analysisResult && (
                <ScoreOverview data={analysisResult} onNavigateTab={setActiveTab} />
              )}

              {activeTab === 'skills' && analysisResult && (
                <SkillsKeywordsView data={analysisResult} />
              )}

              {activeTab === 'recommendations' && analysisResult && (
                <RecommendationsView data={analysisResult} />
              )}

              {activeTab === 'methodology' && <MethodologyView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
