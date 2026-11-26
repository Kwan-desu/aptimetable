import React from 'react';
import { MapPin, User, Users, CalendarPlus } from 'lucide-react';
import { getClassStatus } from '../utils/api';
import { getGoogleCalendarUrl } from '../utils/calendar';

function getModuleRailColor(modId = '') {
  let hash = 0;
  for (let i = 0; i < modId.length; i++) {
    hash = (hash << 5) - hash + modId.charCodeAt(i);
    hash |= 0;
  }
  const idx = Math.abs(hash) % 4;
  switch (idx) {
    case 0:
      return 'bg-[var(--md-sys-color-primary)]';
    case 1:
      return 'bg-[var(--md-sys-color-secondary)]';
    case 2:
      return 'bg-[var(--md-sys-color-tertiary)]';
    default:
      return 'bg-[var(--md-sys-color-outline)]';
  }
}

export default function ClassCard({ cls, now, compact = false }) {
  const status = getClassStatus(cls, now);
  const isOngoing = status === 'ongoing';
  const isPast = status === 'past';
  const railColor = getModuleRailColor(cls.MODID || cls.MODULE_NAME);

  const containerStyle = isOngoing
    ? 'bg-[var(--md-sys-color-primary-container)]/35 border-[var(--md-sys-color-primary)]/60'
    : isPast
    ? 'bg-[var(--md-sys-color-surface-container-low)] border-[var(--md-sys-color-outline-variant)]/35 opacity-75'
    : 'bg-[var(--md-sys-color-surface-container-lowest)] border-[var(--md-sys-color-outline-variant)]/50 hover:border-[var(--md-sys-color-outline-variant)]';

  return (
    <article
      className={`relative flex overflow-hidden rounded-xl border transition-colors duration-150 ${containerStyle}`}
      aria-label={`${cls.MODULE_NAME || 'Class'}, ${cls.TIME_FROM} to ${cls.TIME_TO}, Room ${cls.ROOM || 'TBA'}`}
    >
      <div className={`w-1 shrink-0 ${railColor}`} aria-hidden="true" />

      <div className={`flex-1 min-w-0 ${compact ? 'p-3 space-y-2' : 'p-4 space-y-2.5'}`}>
        {/* Top row: tabular time range + status + quick calendar action */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-mono-tabular ${compact ? 'text-xs' : 'text-sm'} font-medium ${
                isOngoing ? 'text-[var(--md-sys-color-primary)]' : 'text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              {cls.TIME_FROM} – {cls.TIME_TO}
            </span>

            {cls.MODID && (
              <span className="font-mono-tabular text-xs text-[var(--md-sys-color-outline)] truncate">
                {cls.MODID}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOngoing && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                In session
              </span>
            )}
            {isPast && (
              <span className="text-xs text-[var(--md-sys-color-outline)]">Completed</span>
            )}
            {!compact && cls.TIME_FROM_ISO && cls.TIME_TO_ISO && (
              <a
                href={getGoogleCalendarUrl(cls)}
                target="_blank"
                rel="noopener noreferrer"
                title="Add class to Google Calendar"
                aria-label={`Add ${cls.MODULE_NAME || 'class'} to Google Calendar`}
                className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--md-sys-color-outline)] hover:text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
              >
                <CalendarPlus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Module name */}
        <h3
          className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-[var(--md-sys-color-on-surface)] leading-snug`}
        >
          {cls.MODULE_NAME}
        </h3>

        {/* Room plaque, lecturer, group */}
        <div className="flex items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)] flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular font-medium text-[var(--md-sys-color-on-surface)] px-2 py-1 rounded-md bg-[var(--md-sys-color-surface-container)]">
            <MapPin className="w-3.5 h-3.5 text-[var(--md-sys-color-on-surface-variant)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{cls.ROOM || 'TBA'}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 min-w-0 max-w-[240px]">
            <User className="w-3.5 h-3.5 text-[var(--md-sys-color-outline)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{cls.NAME || cls.LECTID || 'Staff'}</span>
          </span>

          {cls.GROUPING && (
            <span className="inline-flex items-center gap-1 text-[var(--md-sys-color-outline)]">
              <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Group {cls.GROUPING}</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
