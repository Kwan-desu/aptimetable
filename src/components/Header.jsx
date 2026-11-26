import React from 'react';
import { Settings, RefreshCw, Calendar, DoorOpen, Compass, Download } from 'lucide-react';

export default function Header({
  activeTab,
  setActiveTab,
  onOpenSettings,
  onRefresh,
  loading,
  selectedIntake,
  onOpenIntakeModal,
  canInstall,
  onInstall
}) {
  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--md-sys-color-surface)]/95 backdrop-blur-sm border-b border-[var(--md-sys-color-outline-variant)]/40 pt-[env(safe-area-inset-top)] transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3">
        {/* Brand & Active Intake */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
              aria-hidden="true"
            >
              <Calendar className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <span className="hidden sm:inline text-base font-semibold tracking-tight text-[var(--md-sys-color-on-surface)]">
              APTimetable
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[var(--md-sys-color-outline-variant)]/60" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenIntakeModal}
            title="Switch course intake code"
            className="flex items-center gap-2 h-10 md:h-9 px-3 rounded-lg bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] text-xs font-medium border border-[var(--md-sys-color-outline-variant)]/50 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] min-w-0"
          >
            <Compass className="w-4 h-4 text-[var(--md-sys-color-on-surface-variant)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-mono-tabular truncate max-w-[155px] sm:max-w-[200px]">
              {selectedIntake || 'Select intake'}
            </span>
          </button>
        </div>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:inline-flex p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40"
          aria-label="Main navigation"
        >
          <button
            type="button"
            onClick={() => setActiveTab('timetable')}
            aria-current={activeTab === 'timetable' ? 'page' : undefined}
            className={`flex items-center gap-2 h-8 px-3.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
              activeTab === 'timetable'
                ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
            }`}
          >
            <Calendar className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Timetable</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('classroom')}
            aria-current={activeTab === 'classroom' ? 'page' : undefined}
            className={`flex items-center gap-2 h-8 px-3.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
              activeTab === 'classroom'
                ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
            }`}
          >
            <DoorOpen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Classroom finder</span>
          </button>
        </nav>

        {/* Utility Actions */}
        <div className="flex items-center gap-1">
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              aria-label="Install APTimetable app"
              title="Install app"
              className="inline-flex items-center gap-1.5 h-10 md:h-9 px-2.5 md:px-3 rounded-lg bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] hover:opacity-90 text-xs font-medium transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
            >
              <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh timetable data"
            title="Refresh timetable data"
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? 'animate-spin text-[var(--md-sys-color-primary)]' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="hidden md:inline-flex w-10 h-10 rounded-lg items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            <Settings className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
