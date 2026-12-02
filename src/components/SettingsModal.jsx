import React, { useEffect } from 'react';
import { X, Sun, Moon, Laptop, RefreshCw, Check, Sliders, Download, Smartphone, HardDrive, WifiOff } from 'lucide-react';
import { formatLastSynced } from '../utils/offlineCache';

const PALETTES = [
  { key: 'indigo', name: 'Indigo', desc: 'Deep blue and slate', primaryColor: '#3949AB', secondaryColor: '#E3E7FD' },
  { key: 'emerald', name: 'Emerald', desc: 'Forest green and mint', primaryColor: '#046C4E', secondaryColor: '#D5F3E6' },
  { key: 'rose', name: 'Rose', desc: 'Muted berry and blush', primaryColor: '#983B5E', secondaryColor: '#FCE0E8' },
  { key: 'amber', name: 'Amber', desc: 'Warm ochre and sand', primaryColor: '#8A4F00', secondaryColor: '#FCE6D0' },
  { key: 'violet', name: 'Violet', desc: 'Deep plum and lilac', primaryColor: '#664B9A', secondaryColor: '#ECE2FC' }
];

export default function SettingsModal({
  isOpen,
  onClose,
  themeMode,
  setThemeMode,
  colorPalette,
  setColorPalette,
  selectedIntake,
  onOpenIntakeDialog,
  onRefresh,
  loading,
  isOnline = true,
  lastSyncedAt = null,
  cachedWeeksCount = 0,
  cachedClassesCount = 0,
  nowMs,
  canInstall,
  isInstalled,
  onInstall
}) {
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] border-t sm:border border-[var(--md-sys-color-outline-variant)]/50 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-[var(--md-sys-color-outline-variant)]" />
        </div>

        <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--md-sys-color-outline-variant)]/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center"
              aria-hidden="true"
            >
              <Sliders className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 id="settings-dialog-title" className="text-base font-semibold text-[var(--md-sys-color-on-surface)]">
                Preferences
              </h2>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Theme, accent palette, and app install
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Color Mode */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
              Color mode
            </h3>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40">
              {[
                { id: 'system', label: 'System', icon: Laptop },
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon }
              ].map((m) => {
                const Icon = m.icon;
                const active = themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setThemeMode(m.id)}
                    aria-pressed={active}
                    className={`h-10 sm:h-9 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                      active
                        ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                        : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Accent Palette */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
              Accent palette
            </h3>
            <div className="space-y-1.5">
              {PALETTES.map((p) => {
                const isSelected = colorPalette === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setColorPalette(p.key)}
                    aria-pressed={isSelected}
                    className={`w-full p-3 rounded-xl text-left border transition-colors duration-150 flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                      isSelected
                        ? 'bg-[var(--md-sys-color-primary-container)]/60 text-[var(--md-sys-color-on-surface)] border-[var(--md-sys-color-primary)]'
                        : 'bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)] border-[var(--md-sys-color-outline-variant)]/40 hover:bg-[var(--md-sys-color-surface-container)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: p.primaryColor }}
                        aria-hidden="true"
                      >
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: p.secondaryColor }}
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium">{p.name}</div>
                        <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">{p.desc}</div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[var(--md-sys-color-primary)] shrink-0" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Install as App (PWA) */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
              Install app (Desktop &amp; Mobile)
            </h3>
            <div className="p-4 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/40 space-y-3">
              {isInstalled ? (
                <div className="flex items-center gap-2.5 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  <Check className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>APTimetable is installed on this device</span>
                </div>
              ) : canInstall ? (
                <>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] leading-relaxed">
                    Install APTimetable for full-screen mobile navigation, desktop window mode, and offline timetable access.
                  </p>
                  <button
                    type="button"
                    onClick={onInstall}
                    className="w-full h-10 sm:h-9 px-4 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-xs font-medium flex items-center justify-center gap-2 hover:opacity-95 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                  >
                    <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Install APTimetable</span>
                  </button>
                </>
              ) : (
                <div className="flex items-start gap-2.5 text-xs text-[var(--md-sys-color-on-surface-variant)] leading-relaxed">
                  <Smartphone className="w-4 h-4 text-[var(--md-sys-color-outline)] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    On iPhone/iPad, tap Share then &ldquo;Add to Home Screen&rdquo;. On desktop Chrome or Edge, click the install icon in the address bar.
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Course Intake & Sync */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
              Course intake and sync
            </h3>
            <div className="p-4 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-[var(--md-sys-color-outline)]">Active intake</div>
                  <div className="font-mono-tabular text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                    {selectedIntake || 'None selected'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenIntakeDialog();
                  }}
                  className="h-9 sm:h-8 px-3 rounded-lg text-xs font-medium bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50 hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                >
                  Change intake
                </button>
              </div>

              <div className="pt-2.5 border-t border-[var(--md-sys-color-outline-variant)]/35 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-[var(--md-sys-color-on-surface-variant)] min-w-0">
                  {isOnline ? (
                    <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--md-sys-color-on-surface)] truncate">
                      {cachedClassesCount > 0
                        ? `Saved offline · ${cachedWeeksCount} ${cachedWeeksCount === 1 ? 'week' : 'weeks'}`
                        : 'No offline data saved yet'}
                    </div>
                    <div className="text-[11px] text-[var(--md-sys-color-outline)]">
                      {lastSyncedAt
                        ? `Last synced ${formatLastSynced(lastSyncedAt, nowMs)}`
                        : 'Connect once to cache the weekly timetable'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading || !isOnline}
                className="w-full h-10 sm:h-9 px-4 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-xs font-medium flex items-center justify-center gap-2 hover:opacity-95 transition-opacity duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {!isOnline
                    ? 'Offline — using saved data'
                    : loading
                      ? 'Syncing...'
                      : 'Sync timetable now'}
                </span>
              </button>
            </div>
          </section>
        </div>

        <div className="px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:py-3.5 border-t border-[var(--md-sys-color-outline-variant)]/40 bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between text-xs text-[var(--md-sys-color-outline)]">
          <span className="hidden sm:inline">Shortcuts: 1 Timetable · 2 Rooms</span>
          <span className="sm:hidden">APTimetable</span>
          <button
            type="button"
            onClick={onClose}
            className="h-10 sm:h-9 px-4 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-medium hover:opacity-95 transition-opacity duration-150 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
