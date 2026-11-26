import React, { useState, useMemo } from 'react';
import {
  Clock,
  Search,
  ArrowUpDown,
  DoorOpen,
  CheckCircle2,
  User,
  X
} from 'lucide-react';
import { findClassrooms } from '../utils/classroom';
import { parseTimeToMinutes, getTodayInfo } from '../utils/api';
import RoomModal from './RoomModal';

const SCHOOL_DAYS = [
  { key: 'MON', label: 'Mon' },
  { key: 'TUE', label: 'Tue' },
  { key: 'WED', label: 'Wed' },
  { key: 'THU', label: 'Thu' },
  { key: 'FRI', label: 'Fri' }
];

function getInitialTimeWindow() {
  const now = new Date();
  const startTotal = now.getHours() * 60 + now.getMinutes();
  const endTotal = Math.min(23 * 60 + 59, startTotal + 60);
  const fmt = (mins) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  return { from: fmt(startTotal), to: fmt(endTotal) };
}

export default function ClassroomFinderTab({
  allTimetables,
  availableWeeks,
  selectedWeekKey,
  onSelectWeek
}) {
  const [selectedDay, setSelectedDay] = useState(() => getTodayInfo().defaultSchoolDay);
  const [fromTime, setFromTime] = useState(() => getInitialTimeWindow().from);
  const [toTime, setToTime] = useState(() => getInitialTimeWindow().to);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('room_asc');
  const [inspectingRoom, setInspectingRoom] = useState(null);

  const isTimeRangeInvalid = parseTimeToMinutes(toTime) <= parseTimeToMinutes(fromTime);

  const applyPreset = (preset) => {
    if (preset === 'now') {
      const win = getInitialTimeWindow();
      setFromTime(win.from);
      setToTime(win.to);
    } else if (preset === 'morning') {
      setFromTime('08:30');
      setToTime('12:30');
    } else if (preset === 'afternoon') {
      setFromTime('13:30');
      setToTime('17:30');
    } else if (preset === 'fullday') {
      setFromTime('08:30');
      setToTime('18:30');
    }
  };

  const allEvaluatedRooms = useMemo(() => {
    return findClassrooms(
      allTimetables,
      selectedDay,
      fromTime,
      toTime,
      selectedCategory,
      '',
      'all',
      sortBy,
      selectedWeekKey
    );
  }, [allTimetables, selectedDay, fromTime, toTime, selectedCategory, sortBy, selectedWeekKey]);

  const stats = useMemo(() => {
    let freeCount = 0;
    let occupiedCount = 0;
    allEvaluatedRooms.forEach((r) => {
      if (r.status === 'free') freeCount++;
      else occupiedCount++;
    });
    return { total: allEvaluatedRooms.length, free: freeCount, occupied: occupiedCount };
  }, [allEvaluatedRooms]);

  const displayedRooms = useMemo(() => {
    return findClassrooms(
      allTimetables,
      selectedDay,
      fromTime,
      toTime,
      selectedCategory,
      searchQuery,
      statusFilter,
      sortBy,
      selectedWeekKey
    );
  }, [
    allTimetables,
    selectedDay,
    fromTime,
    toTime,
    selectedCategory,
    searchQuery,
    statusFilter,
    sortBy,
    selectedWeekKey
  ]);

  return (
    <div className="space-y-5">
      {/* Filter & Control Panel */}
      <section className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/45 space-y-4">
        {/* Row 1: Day, week, and room category */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40">
              {SCHOOL_DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  aria-pressed={selectedDay === d.key}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                    selectedDay === d.key
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                      : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {availableWeeks.length > 1 && (
              <select
                value={selectedWeekKey}
                onChange={(e) => onSelectWeek(e.target.value)}
                aria-label="Select week"
                className="h-10 px-3 rounded-xl text-xs font-medium bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] border border-[var(--md-sys-color-outline-variant)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] cursor-pointer"
              >
                {availableWeeks.map((w) => (
                  <option key={w.key} value={w.key}>
                    {w.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40 overflow-x-auto">
            {[
              { id: 'all', label: 'All spaces' },
              { id: 'classroom', label: 'Classrooms' },
              { id: 'laboratory', label: 'Labs' },
              { id: 'auditorium', label: 'Auditoriums' }
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                aria-pressed={selectedCategory === cat.id}
                className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                  selectedCategory === cat.id
                    ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                    : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Status filter and time window */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]/35">
          <div className="inline-flex p-1 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]/40 text-xs font-medium overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              aria-pressed={statusFilter === 'all'}
              className={`flex items-center gap-2 h-8 px-3 rounded-lg transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                statusFilter === 'all'
                  ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] shadow-xs'
                  : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              <span>All</span>
              <span className="font-mono-tabular text-[var(--md-sys-color-outline)]">{stats.total}</span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('free')}
              aria-pressed={statusFilter === 'free'}
              className={`flex items-center gap-2 h-8 px-3 rounded-lg transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                statusFilter === 'free'
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'free' ? 'bg-white' : 'bg-emerald-500'}`}
                aria-hidden="true"
              />
              <span>Available</span>
              <span className={`font-mono-tabular ${statusFilter === 'free' ? 'text-white/85' : 'text-[var(--md-sys-color-outline)]'}`}>
                {stats.free}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('occupied')}
              aria-pressed={statusFilter === 'occupied'}
              className={`flex items-center gap-2 h-8 px-3 rounded-lg transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                statusFilter === 'occupied'
                  ? 'bg-amber-600 text-white'
                  : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'occupied' ? 'bg-white' : 'bg-amber-500'}`}
                aria-hidden="true"
              />
              <span>Occupied</span>
              <span className={`font-mono-tabular ${statusFilter === 'occupied' ? 'text-white/85' : 'text-[var(--md-sys-color-outline)]'}`}>
                {stats.occupied}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
                aria-label="From time"
                className="flex-1 sm:flex-none h-10 sm:h-9 px-2.5 rounded-lg font-mono-tabular text-xs font-medium bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)]"
              />
              <span className="text-xs text-[var(--md-sys-color-outline)]">to</span>
              <input
                type="time"
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                aria-label="To time"
                aria-invalid={isTimeRangeInvalid}
                className={`flex-1 sm:flex-none h-10 sm:h-9 px-2.5 rounded-lg font-mono-tabular text-xs font-medium bg-[var(--md-sys-color-surface-container-lowest)] border focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)] ${
                  isTimeRangeInvalid ? 'border-rose-500' : 'border-[var(--md-sys-color-outline-variant)]/50'
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'now', label: 'Now' },
                { id: 'morning', label: 'Morning' },
                { id: 'afternoon', label: 'Afternoon' },
                { id: 'fullday', label: 'Full day' }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="h-9 sm:h-8 px-3 sm:px-2.5 rounded-lg text-xs font-medium shrink-0 bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-high)] transition-colors duration-150 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isTimeRangeInvalid && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            End time should be later than start time — using a 30-minute window from {fromTime} instead
          </p>
        )}

        {/* Row 3: Search and sort */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]/35">
          <div className="md:col-span-2 relative">
            <Search
              className="w-4 h-4 absolute left-3 top-3 sm:top-2.5 text-[var(--md-sys-color-outline)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search rooms, modules, or lecturers"
              placeholder="Search room (e.g. b89, b 8 6), module, or lecturer"
              className="w-full h-10 sm:h-9 pl-9 pr-9 rounded-lg text-sm bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-outline)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-3 sm:top-2.5 text-[var(--md-sys-color-outline)] hover:text-[var(--md-sys-color-on-surface)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 h-10 sm:h-9 px-3 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/50">
            <ArrowUpDown className="w-4 h-4 text-[var(--md-sys-color-outline)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort classrooms"
              className="w-full bg-transparent text-xs font-medium text-[var(--md-sys-color-on-surface)] focus:outline-none cursor-pointer"
            >
              <option value="room_asc">Room name (A–Z)</option>
              <option value="room_desc">Room name (Z–A)</option>
              <option value="longest_free">Longest free time</option>
              <option value="occupied_first">Occupied first</option>
              <option value="category">Space type</option>
            </select>
          </div>
        </div>
      </section>

      {/* Results summary */}
      <div className="flex items-center justify-between px-1 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
            <span className="font-mono-tabular">{displayedRooms.length}</span>{' '}
            {displayedRooms.length === 1 ? 'room' : 'rooms'}
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--md-sys-color-outline)]">
            {selectedDay} · {fromTime}–{toTime} · {stats.free} free, {stats.occupied} occupied
          </span>
        </div>

        {searchQuery && (
          <span className="text-xs text-[var(--md-sys-color-primary)]">
            Matching &ldquo;{searchQuery}&rdquo;
          </span>
        )}
      </div>

      {/* Room Directory Grid */}
      {displayedRooms.length === 0 ? (
        <section className="py-20 text-center space-y-3 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/45 p-8">
          <DoorOpen className="w-9 h-9 mx-auto text-[var(--md-sys-color-outline)]" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="text-base font-semibold text-[var(--md-sys-color-on-surface)]">
            No classrooms found
          </h3>
          <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] max-w-sm mx-auto">
            No rooms matched your current filters. Clear the search or switch back to all spaces.
          </p>
          {(statusFilter !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="h-9 px-4 rounded-lg text-xs font-medium bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-95 transition-opacity duration-150 cursor-pointer"
            >
              Show all rooms
            </button>
          )}
        </section>
      ) : (
        <section
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"
          aria-label="Classroom directory"
        >
          {displayedRooms.map((room) => {
            const isFree = room.status === 'free';
            const isUpcoming = room.occupancyType === 'upcoming';
            const isClosed = room.occupancyType === 'closed';
            const durationMins = Number(room.freeDurationMins) || 0;
            const freeHours = Math.floor(durationMins / 60);
            const freeMins = durationMins % 60;
            const freeText =
              durationMins >= 720 || !room.nextClass
                ? 'Free all day'
                : freeHours > 0
                ? `${freeHours}h ${freeMins > 0 ? `${freeMins}m ` : ''}free`
                : freeMins > 0
                ? `${freeMins}m free`
                : 'Free now';
            const upcomingBadgeText =
              durationMins > 0
                ? `Free ${freeHours > 0 ? `${freeHours}h ` : ''}${freeMins > 0 ? `${freeMins}m` : ''}`.trim()
                : `Starts ${room.currentClass?.TIME_FROM || ''}`;
            const statusAriaLabel = isFree
              ? freeText
              : isClosed
              ? 'Closed'
              : isUpcoming
              ? `${upcomingBadgeText}, class at ${room.currentClass?.TIME_FROM || ''}`
              : 'In session';

            const catLabel =
              room.category === 'laboratory'
                ? 'Computer lab'
                : room.category === 'auditorium'
                ? 'Auditorium'
                : 'Classroom';

            return (
              <div
                key={room.room}
                role="button"
                tabIndex={0}
                onClick={() => setInspectingRoom(room)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectingRoom(room);
                  }
                }}
                aria-label={`View schedule for ${room.room}, ${statusAriaLabel}`}
                className={`p-4 rounded-xl border transition-colors duration-150 cursor-pointer flex flex-col justify-between space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                  isFree
                    ? 'bg-[var(--md-sys-color-surface-container-lowest)] border-[var(--md-sys-color-outline-variant)]/50 hover:border-[var(--md-sys-color-outline-variant)]'
                    : isUpcoming
                    ? 'bg-[var(--md-sys-color-surface-container-lowest)] border-[var(--md-sys-color-primary)]/35 hover:border-[var(--md-sys-color-primary)]/60'
                    : 'bg-[var(--md-sys-color-surface-container-low)] border-amber-500/35 hover:border-amber-500/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-mono-tabular font-semibold text-sm text-[var(--md-sys-color-on-surface)] truncate">
                      {room.room}
                    </h3>
                    <span className="text-xs text-[var(--md-sys-color-outline)]">
                      {catLabel}
                    </span>
                  </div>

                  {isFree ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-xs font-medium shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">{freeText}</span>
                    </span>
                  ) : isUpcoming ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-xs font-medium shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--md-sys-color-primary)] shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">{upcomingBadgeText}</span>
                    </span>
                  ) : isClosed ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] text-xs font-medium shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--md-sys-color-outline)] shrink-0" aria-hidden="true" />
                      <span>Closed</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-medium shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                      <span>In session</span>
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/30 space-y-1 text-xs">
                  {room.isOccupied && room.currentClass ? (
                    <>
                      <div
                        className={`flex items-center justify-between gap-2 font-medium ${
                          isUpcoming
                            ? 'text-[var(--md-sys-color-primary)]'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <span className="font-mono-tabular flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            {isUpcoming ? 'Starts ' : ''}
                            {room.currentClass.TIME_FROM}–{room.currentClass.TIME_TO}
                          </span>
                        </span>
                        {room.currentClass.INTAKE && (
                          <span className="font-mono-tabular text-[11px] truncate">
                            {room.currentClass.INTAKE}
                          </span>
                        )}
                      </div>
                      <div className="font-medium text-[var(--md-sys-color-on-surface)] line-clamp-1">
                        {room.currentClass.MODULE_NAME}
                      </div>
                      <div className="flex items-center gap-2 text-[var(--md-sys-color-on-surface-variant)] truncate">
                        <User className="w-3.5 h-3.5 text-[var(--md-sys-color-outline)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="truncate">
                          {room.currentClass.NAME || room.currentClass.LECTID || 'Staff'}
                        </span>
                      </div>
                    </>
                  ) : room.nextClass ? (
                    <>
                      <div className="font-mono-tabular text-[var(--md-sys-color-primary)] font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Next {room.nextClass.TIME_FROM}–{room.nextClass.TIME_TO}</span>
                      </div>
                      <div className="font-medium text-[var(--md-sys-color-on-surface)] line-clamp-1">
                        {room.nextClass.MODULE_NAME}
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium py-1">
                      <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>No more classes today</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-[var(--md-sys-color-outline)]">
                    {room.totalClassesToday} {room.totalClassesToday === 1 ? 'session' : 'sessions'}
                  </span>
                  <span className="text-[var(--md-sys-color-primary)] font-medium">
                    Schedule →
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {inspectingRoom && (
        <RoomModal room={inspectingRoom} day={selectedDay} onClose={() => setInspectingRoom(null)} />
      )}
    </div>
  );
}
