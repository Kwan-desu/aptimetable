import React, { useEffect } from 'react';
import { X, Clock, User, CheckCircle2, DoorOpen, Users } from 'lucide-react';

export default function RoomModal({ room, day, onClose }) {
  useEffect(() => {
    if (!room) return;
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
  }, [room, onClose]);

  if (!room) return null;

  const catLabel =
    room.category === 'laboratory'
      ? 'Computer lab'
      : room.category === 'auditorium'
      ? 'Auditorium'
      : 'Classroom';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--md-sys-color-surface)] border-t sm:border border-[var(--md-sys-color-outline-variant)]/50 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[var(--md-sys-color-surface-container-low)]" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-[var(--md-sys-color-outline-variant)]" />
        </div>
        <div className="px-5 py-3.5 sm:py-4 flex items-center justify-between border-b border-[var(--md-sys-color-outline-variant)]/40 bg-[var(--md-sys-color-surface-container-low)]">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center"
              aria-hidden="true"
            >
              <DoorOpen className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="room-modal-title" className="font-mono-tabular text-base font-semibold text-[var(--md-sys-color-on-surface)]">
                  {room.room}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]">
                  {catLabel}
                </span>
              </div>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] mt-0.5">
                {day ? `${day} schedule · ${room.scheduleToday?.length || 0} sessions` : 'Daily schedule'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 max-h-[60dvh] overflow-y-auto space-y-3">
          {room.scheduleToday && room.scheduleToday.length > 0 ? (
            room.scheduleToday.map((item, idx) => (
              <div
                key={`${item.TIME_FROM_ISO || item.TIME_FROM}-${item.MODID || idx}-${idx}`}
                className="p-3.5 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-medium text-[var(--md-sys-color-primary)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.TIME_FROM} – {item.TIME_TO}</span>
                  </span>
                  <span className="font-mono-tabular text-xs text-[var(--md-sys-color-outline)]">
                    {item.INTAKE}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                  {item.MODULE_NAME}
                </h3>

                <div className="text-xs text-[var(--md-sys-color-on-surface-variant)] flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--md-sys-color-outline)]" strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.NAME || item.LECTID || 'Lecturer'}</span>
                  </span>
                  {item.GROUPING && (
                    <span className="flex items-center gap-1 text-[var(--md-sys-color-outline)]">
                      <Users className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Group {item.GROUPING}</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-dashed border-[var(--md-sys-color-outline-variant)]/60 p-6 space-y-2">
              <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" strokeWidth={1.75} aria-hidden="true" />
              <div className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                Open all day
              </div>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] max-w-xs mx-auto">
                No classes are scheduled in {room.room} on {day || 'this day'}.
              </p>
            </div>
          )}
        </div>

        <div className="px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:py-3.5 border-t border-[var(--md-sys-color-outline-variant)]/40 bg-[var(--md-sys-color-surface-container-low)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 sm:h-9 px-4 rounded-lg text-xs font-medium bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-95 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
