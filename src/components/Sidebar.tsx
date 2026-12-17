import {
  BarChart3,
  BookOpen,
  FileSearch,
  Layers,
  Lightbulb,
  ShieldCheck,
  X,
} from 'lucide-react';

export type DashboardTab =
  | 'workspace'
  | 'overview'
  | 'skills'
  | 'recommendations'
  | 'methodology';

interface SidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  hasResults: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  requiresResults?: boolean;
  icon: typeof FileSearch;
}> = [
  { id: 'workspace', label: 'Analyze Workspace', icon: FileSearch },
  { id: 'overview', label: 'Score Dashboard', requiresResults: true, icon: BarChart3 },
  { id: 'skills', label: 'Skills & Keywords', requiresResults: true, icon: Layers },
  { id: 'recommendations', label: 'Recommendations', requiresResults: true, icon: Lightbulb },
  { id: 'methodology', label: 'Methodology & Privacy', icon: BookOpen },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  hasResults,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 px-4 py-6">
      <div>
        <div className="flex items-center justify-between px-2 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white font-display font-bold text-sm">
              TL
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              TalentLens
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="mt-6 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const disabled = Boolean(item.requiresResults && !hasResults);
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active
                    ? 'bg-teal-50 text-teal-900 border border-teal-200'
                    : disabled
                      ? 'text-slate-300 cursor-not-allowed border border-transparent'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-700' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-5 border-t border-slate-200 px-2">
        <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <p>
            Zero-storage privacy. Documents and images are parsed in memory and discarded immediately after scoring.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}
    </>
  );
}
