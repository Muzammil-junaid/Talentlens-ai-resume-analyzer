import { AlertTriangle, Check, Copy, Download, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisResponse } from '../types/analysis';
import { buildMarkdownReport } from '../utils/formatters';

interface RecommendationsViewProps {
  data: AnalysisResponse;
}

type PriorityFilter = 'all' | 'high' | 'medium' | 'low';

export function RecommendationsView({ data }: RecommendationsViewProps) {
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const filteredRecs = data.recommendations.filter(
    (rec) => priorityFilter === 'all' || rec.priority === priorityFilter
  );

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownReport(data));
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `talentlens-analysis-${data.document.filename.replace(/\.[^.]+$/, '')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Actionable Resume Improvements
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Practical, truthful tailoring suggestions based on detected gaps. Never add skills or claims you cannot verify.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copiedMarkdown ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Priority Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200">
          {(['all', 'high', 'medium', 'low'] as PriorityFilter[]).map((prio) => (
            <button
              key={prio}
              type="button"
              onClick={() => setPriorityFilter(prio)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                priorityFilter === prio
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {prio === 'all' ? `All (${data.recommendations.length})` : `${prio} Priority`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recommendations List */}
        <div className="lg:col-span-8 space-y-4">
          {filteredRecs.length > 0 ? (
            filteredRecs.map((rec) => {
              const priorityStyle =
                rec.priority === 'high'
                  ? 'text-rose-700'
                  : rec.priority === 'medium'
                    ? 'text-amber-700'
                    : 'text-emerald-700';

              return (
                <article
                  key={rec.id}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {rec.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">{rec.category}</span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-medium capitalize ${priorityStyle}`}>
                        {rec.priority} priority
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                    {rec.description}
                  </p>

                  <ul className="mt-4 space-y-2 text-sm text-slate-700 list-disc pl-5">
                    {rec.actionItems.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No recommendations match this priority filter.
            </div>
          )}
        </div>

        {/* Weak Areas Sidebar */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Detected Weak Areas ({data.weakAreas.length})
            </h3>
          </div>

          {data.weakAreas.length > 0 ? (
            <div className="mt-4 divide-y divide-slate-100">
              {data.weakAreas.map((weak) => (
                <div key={weak.area} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">{weak.area}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${
                        weak.severity === 'high'
                          ? 'text-rose-700'
                          : weak.severity === 'medium'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      <span>{weak.severity}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{weak.evidence}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{weak.impact}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500 leading-relaxed">
              No major structural or skill coverage weak areas were detected for this job description.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
