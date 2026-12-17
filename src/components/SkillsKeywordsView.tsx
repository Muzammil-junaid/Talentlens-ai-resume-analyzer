import { CheckCircle2, MinusCircle, PlusCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnalysisResponse } from '../types/analysis';

interface SkillsKeywordsViewProps {
  data: AnalysisResponse;
}

type SkillFilter = 'all' | 'matched' | 'missing' | 'extra';

export function SkillsKeywordsView({ data }: SkillsKeywordsViewProps) {
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const allSkills = useMemo(
    () => [...data.skills.matched, ...data.skills.missing, ...data.skills.extra],
    [data.skills]
  );

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSkills.filter((item) => {
      if (skillFilter !== 'all' && item.status !== skillFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allSkills, skillFilter, searchQuery]);

  const filterTabs: Array<{ id: SkillFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Skills', count: allSkills.length },
    { id: 'matched', label: 'Matched', count: data.skills.matched.length },
    { id: 'missing', label: 'Missing', count: data.skills.missing.length },
    { id: 'extra', label: 'Additional', count: data.skills.extra.length },
  ];

  return (
    <div className="space-y-6">
      {/* Skills Table Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Skill Alignment Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {data.skills.matched.length} matched · {data.skills.missing.length} missing from job requirements · {data.skills.extra.length} additional resume skills
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Filter skills by name or category"
                placeholder="Filter skills..."
                className="w-full sm:w-52 rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200 overflow-x-auto">
              {filterTabs.map((tab) => {
                const active = skillFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSkillFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredSkills.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Skill</th>
                  <th className="py-2.5 px-4">Domain</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4 text-right">JD Mentions</th>
                  <th className="py-2.5 pl-4 text-right">Resume Mentions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSkills.map((skill) => (
                  <tr key={`${skill.status}-${skill.name}`} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {skill.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {skill.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {skill.status === 'matched' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Matched</span>
                        </span>
                      )}
                      {skill.status === 'missing' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                          <MinusCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>Missing</span>
                        </span>
                      )}
                      {skill.status === 'extra' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <PlusCircle className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                          <span>Additional</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 capitalize whitespace-nowrap">
                      {skill.importance}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-700">
                      {skill.jdMentions}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-tabular text-xs text-slate-700">
                      {skill.resumeMentions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-slate-500">
            No skills match your current filter. Clear the search query or select All Skills.
          </div>
        )}
      </section>

      {/* Top Job Keywords + Diagnostics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              High-Signal Job Keywords
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Top domain terms extracted from the job description and their occurrence in your resume
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-4">Term</th>
                  <th className="py-2 px-3">Presence</th>
                  <th className="py-2 px-3 text-right">Salience</th>
                  <th className="py-2 px-3 text-right">JD Count</th>
                  <th className="py-2 pl-3 text-right">Resume Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.keywords.topJobKeywords.map((kw) => (
                  <tr key={kw.term} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 pr-4 font-mono-tabular text-xs font-medium text-slate-900">
                      {kw.term}
                    </td>
                    <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                      {kw.matched ? (
                        <span className="text-emerald-700 font-medium">Present</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Missing</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-xs text-slate-700">
                      {kw.jdScore.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-xs text-slate-700">
                      {kw.jdCount}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono-tabular text-xs text-slate-700">
                      {kw.resumeCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Document & Experience Diagnostics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Structural and quantification signals parsed from your resume
            </p>
          </div>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Detected Standard Sections</dt>
              <dd className="text-right text-xs font-medium text-slate-900">
                {data.diagnostics.detectedSections.join(', ') || 'None'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Missing Standard Sections</dt>
              <dd className="text-right text-xs font-medium text-slate-900">
                {data.diagnostics.missingSections.length > 0
                  ? data.diagnostics.missingSections.join(', ')
                  : 'All core sections present'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Bullet Points Detected</dt>
              <dd className="font-mono-tabular text-xs font-medium text-slate-900">
                {data.diagnostics.bulletCount}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Quantified Impact Bullets</dt>
              <dd className="font-mono-tabular text-xs font-medium text-slate-900">
                {data.diagnostics.quantifiedBulletCount} ({data.diagnostics.quantificationRate}%)
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Action Verb Openings</dt>
              <dd className="font-mono-tabular text-xs font-medium text-slate-900">
                {data.diagnostics.actionVerbCount}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 text-xs">Years Mentioned (Resume vs. JD)</dt>
              <dd className="font-mono-tabular text-xs font-medium text-slate-900">
                {data.diagnostics.estimatedYearsMentioned !== null
                  ? `${data.diagnostics.estimatedYearsMentioned} yrs`
                  : 'Not stated'}{' '}
                /{' '}
                {data.diagnostics.jdYearsRequested !== null
                  ? `${data.diagnostics.jdYearsRequested}+ yrs`
                  : 'Not specified'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
