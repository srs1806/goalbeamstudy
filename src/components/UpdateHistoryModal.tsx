import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, History, Sparkles, X } from 'lucide-react';
import {
  APP_RELEASES,
  AppUpdateChangeItem,
  CURRENT_APP_VERSION,
} from '../data/appUpdates';

interface UpdateHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectChange?: (item: AppUpdateChangeItem) => void;
}

function formatReleaseDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const UpdateHistoryModal: React.FC<UpdateHistoryModalProps> = ({
  isOpen,
  onClose,
  onSelectChange,
}) => {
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

  if (!isOpen || typeof document === 'undefined') return null;

  const releasesNewestFirst = [...APP_RELEASES].reverse();

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[140] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden text-[var(--text-primary)]">
        {/* Header */}
        <div className="px-4 py-3 sm:px-5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/45 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="update-history-title"
                className="text-sm sm:text-base font-black text-[var(--text-primary)] truncate"
              >
                What&apos;s New &amp; Update History
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums truncate">
                v{CURRENT_APP_VERSION} · {releasesNewestFirst.length} releases
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close update history"
            className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-rose-400 text-[var(--text-secondary)] hover:text-rose-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Release Timeline */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
          {releasesNewestFirst.map((release, idx) => {
            const isLatest = idx === 0;
            return (
              <section
                key={release.version}
                className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${
                  isLatest
                    ? 'bg-[var(--bg-elevated)]/70 border-[var(--accent-primary)]/50'
                    : 'bg-[var(--bg-elevated)]/35 border-[var(--border-color)]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--accent-primary)] inline-flex items-center gap-1.5">
                      {isLatest && <Sparkles className="w-3 h-3 shrink-0" />}
                      <span>v{release.version}</span>
                      {isLatest && <span className="text-emerald-500">· Latest</span>}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                      {formatReleaseDate(release.releasedAt)}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                    {release.headline}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {release.summary}
                  </p>
                </div>

                {release.changes.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-[var(--border-color)]/70">
                    {release.changes.map((item) => {
                      const canJump = Boolean(onSelectChange && (item.actionScreen || item.customAction));
                      return (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-start justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span className="text-base leading-none mt-0.5 shrink-0" aria-hidden="true">
                              {item.emoji || '✨'}
                            </span>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                                {item.title}
                              </div>
                              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed break-words">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          {canJump && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectChange?.(item);
                              }}
                              className="h-7 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                            >
                              <span>{item.actionLabel || 'Open'}</span>
                              <ArrowRight className="w-3 h-3 shrink-0" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
};
