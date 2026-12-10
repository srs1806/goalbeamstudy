import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface SubTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  badge?: string | number;
  dataGuideTarget?: string;
}

interface SubTabsProps<T extends string = string> {
  tabs: SubTabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  ariaLabel?: string;
  className?: string;
  fullWidthOnDesktop?: boolean;
}

export function SubTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Section views',
  className = '',
  fullWidthOnDesktop = false,
}: SubTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex max-w-full overflow-x-auto no-scrollbar p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] gap-1 ${
        fullWidthOnDesktop ? 'w-full grid grid-flow-col auto-cols-fr' : 'w-full sm:w-auto'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-guide-target={tab.dataGuideTarget}
            onClick={() => onChange(tab.id)}
            className={`min-h-[38px] px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer flex-1 sm:flex-initial ${
              isActive
                ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] font-bold shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
            }`}
          >
            {Icon && (
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[var(--text-inverse)]' : 'text-[var(--text-muted)]'
                }`}
                strokeWidth={1.8}
              />
            )}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && tab.badge !== '' && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums font-bold ${
                  isActive
                    ? 'bg-black/15 text-[var(--text-inverse)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-color)]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
