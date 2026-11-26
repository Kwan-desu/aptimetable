import React from 'react';
import { Calendar, DoorOpen, Sliders } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, onOpenSettings }) {
  const navItems = [
    { id: 'timetable', label: 'Timetable', icon: Calendar, onClick: () => setActiveTab('timetable') },
    { id: 'classroom', label: 'Rooms', icon: DoorOpen, onClick: () => setActiveTab('classroom') },
    { id: 'settings', label: 'Settings', icon: Sliders, onClick: onOpenSettings }
  ];

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[var(--md-sys-color-surface)]/95 backdrop-blur-md border-t border-[var(--md-sys-color-outline-variant)]/50 pb-[env(safe-area-inset-bottom)]"
      aria-label="Mobile bottom navigation"
    >
      <div className="grid grid-cols-3 h-16 max-w-md mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] ${
                isActive
                  ? 'text-[var(--md-sys-color-primary)]'
                  : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              <span
                className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors duration-150 ${
                  isActive ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : ''
                }`}
                aria-hidden="true"
              >
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2 : 1.75} />
              </span>
              <span className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
