import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCheck,
  Cloud,
  Compass,
  FileText,
  Flame,
  Layers,
  Snowflake,
  Sparkles,
  SunMoon,
  X,
} from 'lucide-react';
import {
  formatFeatureUpdateDate,
  isWithinFeatureUpdateToastWindow,
  type FeatureUpdateEntry,
  type FeatureUpdateIconKey,
} from '../data/featureUpdates';

export function renderFeatureUpdateIcon(icon: FeatureUpdateIconKey, className = 'w-4 h-4') {
  switch (icon) {
    case 'compass':
      return <Compass className={className} strokeWidth={1.75} />;
    case 'layers':
      return <Layers className={className} strokeWidth={1.75} />;
    case 'file-text':
      return <FileText className={className} strokeWidth={1.75} />;
    case 'flame':
      return <Flame className={className} strokeWidth={1.75} />;
    case 'sun-moon':
      return <SunMoon className={className} strokeWidth={1.75} />;
    case 'bell':
      return <Bell className={className} strokeWidth={1.75} />;
    case 'cloud':
      return <Cloud className={className} strokeWidth={1.75} />;
    case 'snowflake':
      return <Snowflake className={className} strokeWidth={1.75} />;
    case 'book-open':
      return <BookOpen className={className} strokeWidth={1.75} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} strokeWidth={1.75} />;
  }
}

interface UpdateHistoryDrawerProps {
  isOpen: boolean;
  updates: FeatureUpdateEntry[];
  dismissedSet: Set<string>;
  unreadCount: number;
  onClose: () => void;
  onTryUpdate: (entry: FeatureUpdateEntry) => void;
  onMarkAllRead: () => void;
}

export const UpdateHistoryDrawer: React.FC<UpdateHistoryDrawerProps> = ({
  isOpen,
  updates,
  dismissedSet,
  unreadCount,
  onClose,
  onTryUpdate,
  onMarkAllRead,
}) => {
  const [rendered, setRendered] = useState(isOpen);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setEntered(true));
      });
      return () => window.cancelAnimationFrame(raf);
    }
    setEntered(false);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setRendered(false), reduced ? 0 : 280);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!rendered || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-history-drawer-title"
      className="fixed inset-0 z-[140] flex justify-end"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity duration-250 ease-out motion-reduce:transition-none ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Right Slide-Over Panel */}
      <aside
        className={`relative z-10 w-full max-w-[420px] h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col text-[var(--text-primary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h2
                id="update-history-drawer-title"
                className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate"
              >
                What&apos;s New &amp; History
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums truncate">
                {updates.length} dated updates
                {unreadCount > 0 ? ` · ${unreadCount} unread` : ' · all caught up'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close What's New drawer"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Updates List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 sm:px-5 space-y-2.5">
          {updates.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                No active updates right now.
              </p>
            </div>
          ) : (
            updates.map((entry) => {
              const isUnread = !dismissedSet.has(entry.id);
              const isRecent48h = isWithinFeatureUpdateToastWindow(entry);
              return (
                <article
                  key={entry.id}
                  className={`rounded-xl border p-3.5 transition-colors space-y-2.5 ${
                    isUnread
                      ? 'bg-[var(--bg-elevated)]/80 border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-elevated)]/30 border-[var(--border-color)]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                        isUnread
                          ? 'bg-[var(--bg-card)] border-[var(--accent-primary)]/45 text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                      }`}
                    >
                      {renderFeatureUpdateIcon(entry.icon, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        <span>{formatFeatureUpdateDate(entry.addedAt)}</span>
                        {entry.importance === 'minor' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans text-[var(--text-secondary)]">
                              Polish
                            </span>
                          </>
                        )}
                        {isRecent48h && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans font-semibold text-emerald-400">
                              Last 48h
                            </span>
                          </>
                        )}
                        {isUnread && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans font-bold text-[var(--accent-primary)]">
                              New
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                        {entry.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {entry.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onTryUpdate(entry)}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <span>{entry.tryLabel || 'Try It'}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Footer: Mark all as read */}
        {unreadCount > 0 && (
          <div className="px-4 py-3 sm:px-5 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/70 shrink-0">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <CheckCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>Mark all as read</span>
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
};
