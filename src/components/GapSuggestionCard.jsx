import React, { useState } from 'react';
import { Coffee, ChevronDown, ChevronUp } from 'lucide-react';

function formatDuration(minutes) {
  const m = Number(minutes) || 0;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h > 0 && rest > 0) return `${h}h ${rest}m`;
  if (h > 0) return `${h}h`;
  return `${rest}m`;
}

export default function GapSuggestionCard({ gap }) {
  const [expanded, setExpanded] = useState(false);
  const timeText = formatDuration(gap.gapMinutes);
  const best = gap.suggestions && gap.suggestions.length > 0 ? gap.suggestions[0] : null;

  return (
    <article
      className="p-4 rounded-xl bg-[var(--md-sys-color-tertiary-container)]/45 border border-[var(--md-sys-color-tertiary)]/25 transition-colors duration-150"
      aria-label={`Study break: ${timeText} between classes`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-lg bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <Coffee className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-[var(--md-sys-color-on-tertiary-container)]">
                {timeText} study break
              </span>
              <span className="font-mono-tabular text-xs text-[var(--md-sys-color-on-tertiary-container)]/80">
                {gap.fromTime} – {gap.toTime}
              </span>
            </div>
            <p className="text-xs text-[var(--md-sys-color-on-tertiary-container)]/80 mt-0.5">
              After <span className="font-mono-tabular font-medium">{gap.previousRoom}</span>
            </p>
          </div>
        </div>

        {gap.suggestions && gap.suggestions.length > 1 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Hide other nearby free rooms' : 'Show more nearby free rooms'}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--md-sys-color-on-tertiary-container)] hover:bg-[var(--md-sys-color-tertiary-container)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-tertiary)] shrink-0"
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {best ? (
        <div className="mt-3 pt-3 border-t border-[var(--md-sys-color-tertiary)]/20 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]">
              Nearest free room: <span className="font-mono-tabular font-semibold">{best.room}</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--md-sys-color-surface-container-lowest)]/80 text-[var(--md-sys-color-on-surface-variant)]">
              {best.label}
            </span>
          </div>
          <span className="font-mono-tabular text-xs text-[var(--md-sys-color-on-tertiary-container)]/80">
            Free for {formatDuration(best.freeMinutes)}
          </span>
        </div>
      ) : (
        <p className="mt-3 pt-3 border-t border-[var(--md-sys-color-tertiary)]/20 text-xs text-[var(--md-sys-color-on-tertiary-container)]/75">
          No open classrooms found during this break
        </p>
      )}

      {expanded && gap.suggestions && gap.suggestions.length > 1 && (
        <div className="mt-3 pt-3 border-t border-[var(--md-sys-color-tertiary)]/20 space-y-2">
          <p className="text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]/80">
            Other free rooms nearby
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {gap.suggestions.slice(1).map((room) => (
              <div
                key={room.room}
                className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)]/40"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular font-medium text-[var(--md-sys-color-on-surface)] truncate">
                    {room.room}
                  </span>
                  <span className="text-[var(--md-sys-color-outline)] shrink-0">
                    {room.label}
                  </span>
                </div>
                <span className="font-mono-tabular text-[var(--md-sys-color-on-surface-variant)] shrink-0">
                  {formatDuration(room.freeMinutes)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
