import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  CalendarDays,
  CalendarPlus,
  Compass,
  Check,
  ArrowUpDown,
  X
} from 'lucide-react';
import ClassCard from './ClassCard';
import GapSuggestionCard from './GapSuggestionCard';
import {
  extractIntakes,
  extractGroupings,
  filterTimetable,
  sortClasses,
  parseTimeToMinutes,
  getTodayInfo
} from '../utils/api';
import { exportToICS } from '../utils/calendar';
import { findNearbyFreeRooms } from '../utils/proximity';
import { matchesRoomQuery } from '../utils/classroom';

const SCHOOL_DAYS = [
  { key: 'MON', label: 'Monday', short: 'Mon' },
  { key: 'TUE', label: 'Tuesday', short: 'Tue' },
  { key: 'WED', label: 'Wednesday', short: 'Wed' },
  { key: 'THU', label: 'Thursday', short: 'Thu' },
  { key: 'FRI', label: 'Friday', short: 'Fri' }
];

export default function TimetableTab({
  allTimetables,
  selectedIntake,
  onSelectIntake,
  availableWeeks,
  selectedWeekKey,
  onSelectWeek,
  intakeModalTrigger,
  onIntakeModalTriggerConsumed,
  onNotify,
  now
}) {
  const [intakeInput, setIntakeInput] = useState(selectedIntake);
  const [selectedGrouping, setSelectedGrouping] = useState(() => {
    return localStorage.getItem('timetable_grouping') || 'All';
  });
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('timetable_view_mode') || 'daily';
  });
  const [sortOption, setSortOption] = useState(() => {
    return localStorage.getItem('timetable_sort_option') || 'time_asc';
  });
  const [selectedDay, setSelectedDay] = useState(() => getTodayInfo().defaultSchoolDay);
  const [searchFilter, setSearchFilter] = useState('');
  const [showIntakeModal, setShowIntakeModal] = useState(false);

  // Keep modal search input synced with active intake
  useEffect(() => {
    setIntakeInput(selectedIntake);
  }, [selectedIntake]);

  // Listen to external trigger from header or settings
  useEffect(() => {
    if (intakeModalTrigger) {
      setShowIntakeModal(true);
      if (onIntakeModalTriggerConsumed) onIntakeModalTriggerConsumed();
    }
  }, [intakeModalTrigger, onIntakeModalTriggerConsumed]);

  // Close intake modal on Escape and lock background scroll
  useEffect(() => {
    if (!showIntakeModal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowIntakeModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showIntakeModal]);

  const allIntakes = useMemo(() => extractIntakes(allTimetables), [allTimetables]);

  const intakeSuggestions = useMemo(() => {
    if (!intakeInput.trim()) return allIntakes.slice(0, 20);
    const query = intakeInput.trim().toUpperCase();
    return allIntakes.filter((code) => code.toUpperCase().includes(query)).slice(0, 25);
  }, [allIntakes, intakeInput]);

  const availableGroupings = useMemo(
    () => extractGroupings(allTimetables, selectedIntake),
    [allTimetables, selectedIntake]
  );

  // Reset grouping if the active intake does not contain the saved group
  useEffect(() => {
    if (selectedGrouping !== 'All' && !availableGroupings.includes(selectedGrouping)) {
      setSelectedGrouping('All');
      localStorage.setItem('timetable_grouping', 'All');
    }
  }, [availableGroupings, selectedGrouping]);

  const handleSelectIntake = (intake) => {
    onSelectIntake(intake);
    setSelectedGrouping('All');
    localStorage.setItem('timetable_grouping', 'All');
    setShowIntakeModal(false);
  };

  const rawIntakeClasses = useMemo(
    () => filterTimetable(allTimetables, selectedIntake, selectedGrouping, selectedWeekKey),
    [allTimetables, selectedIntake, selectedGrouping, selectedWeekKey]
  );

  const intakeClasses = useMemo(() => {
    const seen = new Set();
    const unique = [];

    rawIntakeClasses.forEach((item) => {
      const key = `${item.MODID}_${item.TIME_FROM_ISO}_${item.TIME_TO_ISO}_${item.ROOM}_${item.CLASS_CODE}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    });

    if (!searchFilter.trim()) return unique;
    const q = searchFilter.trim().toUpperCase();
    return unique.filter(
      (c) =>
        (c.MODULE_NAME || '').toUpperCase().includes(q) ||
        (c.MODID || '').toUpperCase().includes(q) ||
        matchesRoomQuery(c.ROOM || '', searchFilter) ||
        (c.NAME || '').toUpperCase().includes(q)
    );
  }, [rawIntakeClasses, searchFilter]);

  const classesByDay = useMemo(() => {
    const map = { MON: [], TUE: [], WED: [], THU: [], FRI: [] };
    intakeClasses.forEach((item) => {
      if (map[item.DAY]) {
        map[item.DAY].push(item);
      }
    });

    Object.keys(map).forEach((day) => {
      map[day] = sortClasses(map[day], sortOption);
    });

    return map;
  }, [intakeClasses, sortOption]);

  const dailyClasses = useMemo(() => classesByDay[selectedDay] || [], [classesByDay, selectedDay]);

  // Study gap detection (only meaningful when sorted chronologically)
  const dailyDisplayItems = useMemo(() => {
    if (viewMode !== 'daily' || dailyClasses.length === 0) return [];
    const chronological = sortOption === 'time_asc';

    const items = [];
    for (let i = 0; i < dailyClasses.length; i++) {
      const current = dailyClasses[i];
      items.push({
        type: 'class',
        data: current,
        id: `class-${current.MODID || ''}-${current.TIME_FROM_ISO || i}-${i}`
      });

      if (chronological && i < dailyClasses.length - 1) {
        const next = dailyClasses[i + 1];
        const currentEnd = parseTimeToMinutes(current.TIME_TO);
        const nextStart = parseTimeToMinutes(next.TIME_FROM);
        const gapMinutes = nextStart - currentEnd;

        if (gapMinutes >= 20) {
          const suggestions = findNearbyFreeRooms(
            allTimetables,
            selectedDay,
            currentEnd,
            nextStart,
            current.ROOM || '',
            selectedWeekKey
          );

          items.push({
            type: 'gap',
            id: `gap-${i}`,
            gapMinutes,
            fromTime: current.TIME_TO,
            toTime: next.TIME_FROM,
            previousRoom: current.ROOM || 'TBA',
            suggestions
          });
        }
      }
    }
    return items;
  }, [viewMode, dailyClasses, sortOption, allTimetables, selectedDay, selectedWeekKey]);

  const todaySchoolDay = useMemo(() => getTodayInfo(now).todaySchoolDay, [now]);

  const handleExportWeek = () => {
    if (!intakeClasses || intakeClasses.length === 0) {
      onNotify?.('No classes available to export for this week');
      return;
    }
    exportToICS(intakeClasses, `Timetable_${selectedIntake || 'APU'}_${selectedWeekKey || 'Week'}.ics`);
    onNotify?.(`Exported ${intakeClasses.length} classes to calendar file`);
  };

  return (
    <div className="space-y-5">
      {/* Control panel */}
      <section className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/45 space-y-4">
        {/* Row 1: Intake, week selector, view toggle, export */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowIntakeModal(true)}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-xs font-medium hover:opacity-95 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--md-sys-color-surface)]"
            >
              <Compass className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular">
                {selectedIntake || 'Choose intake code'}
              </span>
            </button>

            {availableWeeks.length > 0 && (
              <select
                value={selectedWeekKey}
                onChange={(e) => onSelectWeek(e.target.value)}
                aria-label="Select timetable week"
                className="h-9 px-3 rounded-lg text-xs font-medium bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] border border-[var(--md-sys-color-outline-variant)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] cursor-pointer"
              >
                {availableWeeks.map((w) => (
                  <option key={w.key} value={w.key}>
                    {w.label}
                  </option>
                ))}
              </select>
            )}

            {selectedIntake && (
              <span className="font-mono-tabular text-xs text-[var(--md-sys-color-outline)]">
                {intakeClasses.length} {intakeClasses.length === 1 ? 'class' : 'classes'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setViewMode('daily');
                  localStorage.setItem('timetable_view_mode', 'daily');
                }}
                aria-pressed={viewMode === 'daily'}
                className={`h-7 px-3 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                  viewMode === 'daily'
                    ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                    : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
                }`}
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('weekly');
                  localStorage.setItem('timetable_view_mode', 'weekly');
                }}
                aria-pressed={viewMode === 'weekly'}
                className={`h-7 px-3 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                  viewMode === 'weekly'
                    ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                    : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
                }`}
              >
                Week
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportWeek}
              disabled={intakeClasses.length === 0}
              title="Download .ics file for Apple, Google, or Outlook Calendar"
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)] hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)] border border-[var(--md-sys-color-outline-variant)]/50 text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
            >
              <CalendarPlus className="w-4 h-4 text-[var(--md-sys-color-on-surface-variant)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Export .ics</span>
            </button>
          </div>
        </div>

        {/* Row 2: 5-day selector in daily mode */}
        {viewMode === 'daily' && (
          <div className="grid grid-cols-5 gap-2">
            {SCHOOL_DAYS.map((d) => {
              const isSelected = selectedDay === d.key;
              const isToday = todaySchoolDay === d.key;
              const count = classesByDay[d.key]?.length || 0;

              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  aria-pressed={isSelected}
                  className={`py-2.5 px-2 rounded-xl text-center transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center gap-0.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                    isSelected
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] border-transparent'
                      : isToday
                      ? 'bg-[var(--md-sys-color-primary-container)]/50 text-[var(--md-sys-color-on-surface)] border-[var(--md-sys-color-primary)]/40'
                      : 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] border-[var(--md-sys-color-outline-variant)]/40 hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
                    <span>{d.short}</span>
                    {isToday && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[var(--md-sys-color-on-primary)]' : 'bg-[var(--md-sys-color-primary)]'
                        }`}
                        aria-label="Today"
                      />
                    )}
                  </span>
                  <span
                    className={`font-mono-tabular text-xs ${
                      isSelected
                        ? 'text-[var(--md-sys-color-on-primary)]/80'
                        : 'text-[var(--md-sys-color-outline)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Row 3: Search, sort, and group filter */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]/35">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 absolute left-3 top-3 sm:top-2.5 text-[var(--md-sys-color-outline)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                aria-label="Filter timetable classes"
                placeholder="Filter by module, lecturer, or room"
                className="w-full h-10 sm:h-9 pl-9 pr-8 rounded-lg text-sm bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-outline)]"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter('')}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-3 sm:top-2.5 text-[var(--md-sys-color-outline)] hover:text-[var(--md-sys-color-on-surface)] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-2 h-10 sm:h-9 px-3 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50">
              <ArrowUpDown className="w-4 h-4 text-[var(--md-sys-color-outline)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <select
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  localStorage.setItem('timetable_sort_option', e.target.value);
                }}
                aria-label="Sort classes"
                className="bg-transparent text-xs font-medium text-[var(--md-sys-color-on-surface)] focus:outline-none cursor-pointer"
              >
                <option value="time_asc">Time (earliest)</option>
                <option value="time_desc">Time (latest)</option>
                <option value="module_asc">Module (A–Z)</option>
                <option value="room_asc">Room (A–Z)</option>
              </select>
            </div>
          </div>

          {availableGroupings.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs shrink-0">
              <span className="text-xs text-[var(--md-sys-color-outline)] shrink-0 mr-1">
                Group
              </span>
              {availableGroupings.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => {
                    setSelectedGrouping(grp);
                    localStorage.setItem('timetable_grouping', grp);
                  }}
                  aria-pressed={selectedGrouping === grp}
                  className={`h-8 px-3 rounded-lg font-medium text-xs transition-colors duration-150 cursor-pointer shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                    selectedGrouping === grp
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] border-transparent'
                      : 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]/45 hover:text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Timetable Content */}
      {!selectedIntake ? (
        <section className="py-20 text-center space-y-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/45 p-8 max-w-lg mx-auto">
          <div
            className="w-11 h-11 mx-auto rounded-xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center"
            aria-hidden="true"
          >
            <Compass className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[var(--md-sys-color-on-surface)]">
              Select your course intake
            </h2>
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] leading-relaxed">
              Choose your APU intake code to view weekly classes, live session status, and nearby open study rooms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIntakeModal(true)}
            className="h-10 px-5 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-sm font-medium hover:opacity-95 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            Choose intake code
          </button>
        </section>
      ) : viewMode === 'daily' ? (
        <section className="space-y-3" aria-label={`Timetable for ${selectedDay}`}>
          {dailyDisplayItems.length === 0 ? (
            <div className="py-16 text-center space-y-2 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/45 p-6">
              <CalendarDays
                className="w-8 h-8 mx-auto text-[var(--md-sys-color-outline)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h2 className="text-base font-medium text-[var(--md-sys-color-on-surface)]">
                No classes on {SCHOOL_DAYS.find((d) => d.key === selectedDay)?.label || selectedDay}
              </h2>
              <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
                {searchFilter
                  ? 'No classes matched your current filter'
                  : 'Select another weekday or switch to the week view'}
              </p>
            </div>
          ) : (
            dailyDisplayItems.map((item) =>
              item.type === 'class' ? (
                <ClassCard key={item.id} cls={item.data} now={now} />
              ) : (
                <GapSuggestionCard key={item.id} gap={item} />
              )
            )
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3" aria-label="Weekly timetable grid">
          {SCHOOL_DAYS.map((d) => {
            const dayClasses = classesByDay[d.key] || [];
            const isToday = todaySchoolDay === d.key;

            return (
              <div
                key={d.key}
                className={`p-3 rounded-2xl border flex flex-col space-y-3 ${
                  isToday
                    ? 'bg-[var(--md-sys-color-surface-container)] border-[var(--md-sys-color-primary)]/45'
                    : 'bg-[var(--md-sys-color-surface-container-low)] border-[var(--md-sys-color-outline-variant)]/45'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--md-sys-color-outline-variant)]/35">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                      {d.label}
                    </span>
                    {isToday && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--md-sys-color-primary)]"
                        aria-label="Today"
                      />
                    )}
                  </div>
                  <span className="font-mono-tabular text-xs text-[var(--md-sys-color-outline)]">
                    {dayClasses.length}
                  </span>
                </div>

                {dayClasses.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[var(--md-sys-color-outline)]">
                    No classes
                  </div>
                ) : (
                  <div className="space-y-2.5 flex-1">
                    {dayClasses.map((cls, idx) => (
                      <ClassCard
                        key={`${cls.MODID || ''}-${cls.TIME_FROM_ISO || idx}-${idx}`}
                        cls={cls}
                        now={now}
                        compact
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Intake Selector Modal (bottom sheet on mobile, dialog on desktop) */}
      {showIntakeModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intake-dialog-title"
          onClick={() => setShowIntakeModal(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] border-t sm:border border-[var(--md-sys-color-outline-variant)]/50 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
              <span className="w-9 h-1 rounded-full bg-[var(--md-sys-color-outline-variant)]" />
            </div>
            <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--md-sys-color-outline-variant)]/40 flex items-center justify-between">
              <div>
                <h2 id="intake-dialog-title" className="text-base font-semibold text-[var(--md-sys-color-on-surface)]">
                  Select course intake
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] mt-0.5">
                  {allIntakes.length} intakes available
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIntakeModal(false)}
                aria-label="Close dialog"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-outline)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 space-y-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 absolute left-3 top-3 text-[var(--md-sys-color-outline)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={intakeInput}
                  onChange={(e) => setIntakeInput(e.target.value)}
                  aria-label="Search intake code"
                  placeholder="Search intake code (e.g. UCDF2507ICT)"
                  className="w-full h-10 pl-9 pr-4 rounded-lg text-sm bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)]"
                  autoFocus
                />
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
                {intakeSuggestions.length === 0 ? (
                  <p className="text-sm text-[var(--md-sys-color-outline)] text-center py-8">
                    No intake matching &ldquo;{intakeInput}&rdquo;
                  </p>
                ) : (
                  intakeSuggestions.map((intake) => {
                    const isSelected = selectedIntake === intake;
                    return (
                      <button
                        key={intake}
                        type="button"
                        onClick={() => handleSelectIntake(intake)}
                        className={`w-full px-3.5 py-2.5 rounded-lg text-left font-mono-tabular text-sm transition-colors duration-150 flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                          isSelected
                            ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-medium'
                            : 'hover:bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]'
                        }`}
                      >
                        <span>{intake}</span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[var(--md-sys-color-primary)]" strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
