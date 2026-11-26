import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from './components/Header';
import Navbar from './components/Navbar';
import TimetableTab from './components/TimetableTab';
import ClassroomFinderTab from './components/ClassroomFinderTab';
import SettingsModal from './components/SettingsModal';
import { fetchWeeklyTimetable, extractAvailableWeeks, getDefaultWeekKey } from './utils/api';
import { AlertCircle, Star } from 'lucide-react';

const PALETTES = ['theme-indigo', 'theme-emerald', 'theme-rose', 'theme-amber', 'theme-violet'];

function getInitialTab() {
  try {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'classroom' || tab === 'timetable') return tab;
  } catch {
    // ignore invalid URL
  }
  return 'timetable';
}

export default function App() {
  const [allTimetables, setAllTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [intakeModalTrigger, setIntakeModalTrigger] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });

  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('theme_mode') || 'system');
  const [colorPalette, setColorPalette] = useState(() => localStorage.getItem('theme_palette') || 'indigo');
  const [selectedIntake, setSelectedIntake] = useState(() => localStorage.getItem('last_intake') || '');
  const [selectedWeekKey, setSelectedWeekKey] = useState('');

  // Capture PWA install prompt (desktop Chrome/Edge & Android)
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
      setToast('APTimetable installed on your device');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  // Desktop keyboard shortcuts: 1 = Timetable, 2 = Classroom finder
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === '1') setActiveTab('timetable');
      if (e.key === '2') setActiveTab('classroom');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Keep live class status fresh every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Auto-dismiss status toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync theme mode (light/dark/system), palette class, and PWA theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    PALETTES.forEach((p) => root.classList.remove(p));
    root.classList.add(`theme-${colorPalette}`);
    localStorage.setItem('theme_palette', colorPalette);

    const updateDarkMode = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = themeMode === 'dark' || (themeMode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
      const surfaceColor = getComputedStyle(root).getPropertyValue('--md-sys-color-surface').trim();
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta && surfaceColor) {
        themeMeta.setAttribute('content', surfaceColor);
      }
    };

    updateDarkMode();
    localStorage.setItem('theme_mode', themeMode);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (themeMode === 'system') updateDarkMode();
    };
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [themeMode, colorPalette]);

  const availableWeeks = useMemo(() => extractAvailableWeeks(allTimetables), [allTimetables]);

  useEffect(() => {
    if (availableWeeks.length === 0) return;
    const exists = availableWeeks.some((w) => w.key === selectedWeekKey);
    if (!selectedWeekKey || !exists) {
      setSelectedWeekKey(getDefaultWeekKey(availableWeeks));
    }
  }, [availableWeeks, selectedWeekKey]);

  const loadData = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeeklyTimetable(forceRefresh);
      setAllTimetables(data);
      if (forceRefresh) {
        setToast('Timetable data refreshed');
      }
    } catch (err) {
      console.error('Failed to load timetable:', err);
      setError('Unable to fetch timetable data. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectIntake = useCallback((intake) => {
    setSelectedIntake(intake);
    localStorage.setItem('last_intake', intake);
  }, []);

  const handleOpenIntakeModal = useCallback(() => {
    setActiveTab('timetable');
    setIntakeModalTrigger(true);
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] transition-colors duration-150">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--md-sys-color-primary)] focus:text-[var(--md-sys-color-on-primary)] focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onRefresh={() => loadData(true)}
        loading={loading}
        selectedIntake={selectedIntake}
        onOpenIntakeModal={handleOpenIntakeModal}
        canInstall={Boolean(installPrompt) && !isInstalled}
        onInstall={handleInstallApp}
      />

      <main
        id="main-content"
        className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-8 space-y-4 sm:space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 font-medium transition-colors duration-150 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {loading && allTimetables.length === 0 ? (
          <div className="py-24 text-center space-y-4" role="status" aria-live="polite">
            <div
              className="w-8 h-8 mx-auto rounded-full border-2 border-[var(--md-sys-color-outline-variant)] border-t-[var(--md-sys-color-primary)] animate-spin"
              aria-hidden="true"
            />
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
              Loading APU campus timetable
            </p>
          </div>
        ) : activeTab === 'timetable' ? (
          <TimetableTab
            allTimetables={allTimetables}
            selectedIntake={selectedIntake}
            onSelectIntake={handleSelectIntake}
            availableWeeks={availableWeeks}
            selectedWeekKey={selectedWeekKey}
            onSelectWeek={setSelectedWeekKey}
            intakeModalTrigger={intakeModalTrigger}
            onIntakeModalTriggerConsumed={() => setIntakeModalTrigger(false)}
            onNotify={setToast}
            now={now}
          />
        ) : (
          <ClassroomFinderTab
            allTimetables={allTimetables}
            availableWeeks={availableWeeks}
            selectedWeekKey={selectedWeekKey}
            onSelectWeek={setSelectedWeekKey}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 px-4 py-2.5 rounded-xl bg-[var(--md-sys-color-on-surface)] text-[var(--md-sys-color-surface)] text-sm font-medium shadow-lg text-center sm:text-left"
        >
          {toast}
        </div>
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        themeMode={themeMode}
        setThemeMode={setThemeMode}
        colorPalette={colorPalette}
        setColorPalette={setColorPalette}
        selectedIntake={selectedIntake}
        onOpenIntakeDialog={handleOpenIntakeModal}
        onRefresh={() => loadData(true)}
        loading={loading}
        canInstall={Boolean(installPrompt) && !isInstalled}
        isInstalled={isInstalled}
        onInstall={handleInstallApp}
      />

      <footer className="mt-4 md:mt-12 pt-5 pb-24 md:py-6 border-t border-[var(--md-sys-color-outline-variant)]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center">
          <a
            href="https://github.com/Kwan-desu/aptimetable"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 h-10 md:h-9 px-3.5 rounded-lg bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/50 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            <Star className="w-3.5 h-3.5 text-[var(--md-sys-color-primary)]" strokeWidth={1.75} aria-hidden="true" />
            <span>Leave a star on GitHub</span>
          </a>
        </div>
      </footer>

      {/* Fixed Mobile Bottom Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
    </div>
  );
}
