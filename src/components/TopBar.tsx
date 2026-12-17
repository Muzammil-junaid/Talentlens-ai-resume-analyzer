import { FolderInput, Menu, RotateCcw } from 'lucide-react';
import type { DashboardTab } from './Sidebar';

interface TopBarProps {
  activeTab: DashboardTab;
  hasResults: boolean;
  isLoadingSample: boolean;
  onOpenMobileMenu: () => void;
  onLoadSample: () => void;
  onReset: () => void;
}

const TAB_LABELS: Record<DashboardTab, string> = {
  workspace: 'Analyze Workspace',
  overview: 'Score Dashboard',
  skills: 'Skills & Keywords',
  recommendations: 'Recommendations',
  methodology: 'Methodology & Privacy',
};

export function TopBar({
  activeTab,
  hasResults,
  isLoadingSample,
  onOpenMobileMenu,
  onLoadSample,
  onReset,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-8 py-3.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 hidden sm:inline whitespace-nowrap">TalentLens</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-slate-900 truncate">
            {TAB_LABELS[activeTab]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {hasResults && (
          <button
            type="button"
            onClick={onReset}
            aria-label="New Analysis"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Analysis</span>
            <span className="sm:hidden">New</span>
          </button>
        )}
        <button
          type="button"
          onClick={onLoadSample}
          disabled={isLoadingSample}
          aria-label="Load Sample"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <FolderInput className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {isLoadingSample ? 'Loading Sample...' : 'Load Sample'}
          </span>
          <span className="sm:hidden">{isLoadingSample ? 'Loading...' : 'Sample'}</span>
        </button>
      </div>
    </header>
  );
}
