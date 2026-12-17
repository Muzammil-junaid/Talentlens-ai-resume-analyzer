import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Info,
  Layers,
  Lightbulb,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisResponse } from '../types/analysis';
import { formatBytes, getScoreRating } from '../utils/formatters';
import type { DashboardTab } from './Sidebar';

interface ScoreOverviewProps {
  data: AnalysisResponse;
  onNavigateTab: (tab: DashboardTab) => void;
}

const EXTRACTION_LABELS: Record<AnalysisResponse['document']['extractionMethod'], string> = {
  'text-parser': 'Direct Text Parser',
  'vision-ocr': 'Vision OCR',
  'tesseract-ocr': 'Tesseract OCR',
};

export function ScoreOverview({ data, onNavigateTab }: ScoreOverviewProps) {
  const [showExtractedText, setShowExtractedText] = useState(
    data.document.extractionMethod !== 'text-parser'
  );
  const { scores, skills, keywords, diagnostics, document } = data;
  const rating = getScoreRating(scores.overallMatch.value);

  const radialData = [
    {
      name: 'Overall Match',
      value: scores.overallMatch.value,
      fill: '#0F766E',
    },
  ];

  const componentChartData = [
    {
      name: 'Overall',
      score: scores.overallMatch.value,
      fill: '#0F766E',
    },
    {
      name: 'Skills',
      score: scores.skillsMatch.value,
      fill: '#059669',
    },
    {
      name: 'Keywords',
      score: scores.keywordMatch.value,
      fill: '#0284C7',
    },
    {
      name: 'TF-IDF Sim',
      score: scores.textSimilarity.value,
      fill: '#334155',
    },
  ];

  const categoryChartData = skills.categoryCoverage.map((c) => ({
    category: c.category.replace(' & ', ' / '),
    Matched: c.matched,
    Missing: c.required - c.matched,
    coveragePct: c.coveragePct,
  }));

  const kpiCards = [
    {
      metric: scores.overallMatch,
      sub: rating.label,
      accent: rating.toneClass,
    },
    {
      metric: scores.skillsMatch,
      sub: `${skills.matched.length} matched · ${skills.missing.length} missing`,
      accent: 'text-emerald-700',
    },
    {
      metric: scores.keywordMatch,
      sub: `${keywords.matchedCount} of ${keywords.totalTracked} key terms`,
      accent: 'text-sky-700',
    },
    {
      metric: scores.textSimilarity,
      sub: `Cosine ${scores.rawCosineSimilarity.toFixed(2)}`,
      accent: 'text-slate-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Document Context Strip */}
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="h-5 w-5 text-teal-700 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {document.filename}
              </p>
              <p className="text-xs text-slate-500 font-mono-tabular">
                {document.extension.toUpperCase()} · {formatBytes(document.sizeBytes)} ·{' '}
                {EXTRACTION_LABELS[document.extractionMethod]} · {document.wordCount} resume words ·{' '}
                {data.jobDescriptionStats.wordCount} JD words
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowExtractedText((prev) => !prev)}
              aria-expanded={showExtractedText}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <span>{showExtractedText ? 'Hide Extracted Text' : 'View Extracted Text'}</span>
              {showExtractedText ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('skills')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5 text-teal-700" />
              <span>Inspect Skills</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('recommendations')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>View Suggestions ({data.recommendations.length})</span>
            </button>
          </div>
        </div>

        {showExtractedText && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-slate-700">
                Extracted Resume Text ({EXTRACTION_LABELS[document.extractionMethod]})
              </p>
              <span className="text-xs text-slate-500 font-mono-tabular">
                {document.characterCount} chars
              </span>
            </div>
            <pre
              data-testid="extracted-text-preview"
              className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 font-mono-tabular leading-relaxed"
            >
              {document.textPreview}
            </pre>
          </div>
        )}
      </div>

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ metric, sub, accent }) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{metric.label}</span>
                <span className={`text-xs font-medium ${accent}`}>{sub}</span>
              </div>
              <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight text-slate-900">
                {metric.value}%
              </p>
            </div>
            <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
              {metric.explanation}
            </p>
          </div>
        ))}
      </div>

      {/* Primary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Radial Overall Gauge */}
        <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Composite Match Score
            </h3>
            <p className="text-xs text-slate-500 mt-1">{scores.overallMatch.formula}</p>
          </div>

          <div className="relative h-56 w-full my-2" data-testid="overall-radial-chart">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="68%"
                outerRadius="92%"
                barSize={16}
                data={radialData}
                startAngle={220}
                endAngle={-40}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar
                  background={{ fill: '#E2E8F0' }}
                  dataKey="value"
                  cornerRadius={8}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-4xl font-bold text-slate-900">
                {scores.overallMatch.value}%
              </span>
              <span className={`text-xs font-medium mt-1 ${rating.toneClass}`}>
                {rating.label}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Quantified Bullets</span>
            <span className="font-mono-tabular font-medium text-slate-900">
              {diagnostics.quantifiedBulletCount} / {diagnostics.bulletCount} ({diagnostics.quantificationRate}%)
            </span>
          </div>
        </section>

        {/* Score Breakdown BarChart */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Dimension Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Comparison across structured skill alignment, JD term overlap, and TF-IDF cosine similarity
            </p>
          </div>

          <div className="h-60 w-full mt-4" data-testid="dimension-bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={componentChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    color: '#0F172A',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value}%`, 'Score']}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {componentChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <Info className="h-4 w-4 text-teal-700 shrink-0" />
            <span>
              Raw TF-IDF cosine similarity measures whole-document vocabulary overlap; structured skill match reflects extracted technical requirements.
            </span>
          </div>
        </section>
      </div>

      {/* Category Coverage + Quick Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Skill Coverage by Domain
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Matched vs. missing job requirements grouped by technical domain
            </p>
          </div>

          {categoryChartData.length > 0 ? (
            <div className="h-64 w-full mt-4" data-testid="category-coverage-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={130}
                    tick={{ fill: '#334155', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '8px',
                      color: '#0F172A',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Matched" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Missing" stackId="a" fill="#E11D48" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              No domain-categorized technical skills were detected in the job description. Check the Keywords view for term overlap.
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Priority Takeaways
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Top findings from structural and skill gap analysis
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-medium text-emerald-700 mb-1.5">
                  Strongest Matched Skills
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {skills.matched.length > 0
                    ? skills.matched
                        .slice(0, 8)
                        .map((s) => s.name)
                        .join(' · ')
                    : 'No direct taxonomy skills matched yet.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-medium text-rose-700 mb-1.5">
                  Top Missing Requirements
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {skills.missing.length > 0
                    ? skills.missing
                        .slice(0, 6)
                        .map((s) => s.name)
                        .join(' · ')
                    : 'Zero missing requirements from detected job skills.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500 mb-1.5">
                  Structure & Section Check
                </p>
                <div className="flex items-center gap-2 text-sm text-slate-800">
                  <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />
                  <span>
                    Detected sections: {diagnostics.detectedSections.join(', ') || 'Unlabeled'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('recommendations')}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <span>Open Improvement Plan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
}
