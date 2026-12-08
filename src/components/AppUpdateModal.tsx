import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  RefreshCw,
  X,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PendingAppUpdateSummary, AppUpdateChangeItem } from '../data/appUpdates';
import logoImg256 from '../assets/logo-256.png';

interface AppUpdateModalProps {
  update: PendingAppUpdateSummary | null;
  onDismiss: () => void;
  onOpenChangeTarget: (item: AppUpdateChangeItem) => void;
  onReloadToLatest?: () => void;
}

const DEFAULT_VISIBLE_ITEMS = 2;

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  update,
  onDismiss,
  onOpenChangeTarget,
  onReloadToLatest,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    setExpanded(false);
    setIsClosing(false);
  }, [update?.latestVersion]);

  if (!update || !update.changes || update.changes.length === 0) {
    return null;
  }

  const resolveDefaultLabel = (item: AppUpdateChangeItem): string => {
    if (item.actionLabel) return item.actionLabel;
    if (item.scope === 'form-change') return 'Update Form';
    return 'Try';
  };

  const triggerDismiss = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      onDismiss();
    }, 190);
  };

  const totalCount = update.changes.length;
  const visibleChanges = expanded
    ? update.changes
    : update.changes.slice(0, DEFAULT_VISIBLE_ITEMS);
  const hiddenCount = Math.max(0, totalCount - DEFAULT_VISIBLE_ITEMS);

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-labelledby="app-update-toaster-title"
      className="fixed bottom-[78px] sm:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-[126] sm:w-[400px] pointer-events-none"
    >
      <div
        className={`pointer-events-auto relative w-full rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-xl border border-[var(--accent-primary)]/45 shadow-[0_18px_45px_-10px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col text-[var(--text-primary)] ${
          isClosing ? 'toaster-grade-exit' : 'toaster-grade-enter'
        }`}
      >
        {/* Toaster Top Accent Bar + Shimmer */}
        <div
          aria-hidden="true"
          className="relative h-1 w-full bg-gradient-to-r from-[var(--accent-primary)] via-emerald-400 to-amber-400 overflow-hidden shrink-0"
        >
          <div className="toaster-accent-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
        </div>

        {/* Compact Toaster Header */}
        <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)]/75 border-b border-[var(--border-color)] flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={logoImg256}
                alt="Goalbeam Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[var(--accent-primary)] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>New Feature · v{update.latestVersion}</span>
              </div>
              <h2
                id="app-update-toaster-title"
                className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-snug truncate"
              >
                {update.headline}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={triggerDismiss}
            aria-label="Close update notification"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Compact Feature List */}
        <div className="max-h-[42dvh] sm:max-h-[270px] overflow-y-auto p-3 space-y-2">
          {visibleChanges.map((item) => {
            const canOpenTarget = Boolean(
              item.actionScreen || item.customAction || item.scope === 'form-change'
            );

            return (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border border-[var(--border-color)] hover:border-[var(--accent-primary)]/50 bg-[var(--bg-elevated)]/55 transition-colors flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-base shrink-0 shadow-sm"
                  >
                    {item.emoji || (item.scope === 'form-change' ? '📝' : '✨')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold text-[var(--text-primary)] leading-snug break-words">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug break-words mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                {canOpenTarget && (
                  <button
                    type="button"
                    onClick={() => onOpenChangeTarget(item)}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-opacity whitespace-nowrap shrink-0"
                  >
                    <span>{resolveDefaultLabel(item)}</span>
                    <ArrowRight className="w-3 h-3" strokeWidth={2} />
                  </button>
                )}
              </div>
            );
          })}

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-full py-1.5 rounded-lg text-[11px] font-bold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              {expanded ? (
                <>
                  <span>Show fewer</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Show {hiddenCount} more update{hiddenCount > 1 ? 's' : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>

        {/* Compact Toaster Footer */}
        <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)]/85 border-t border-[var(--border-color)] flex items-center justify-end gap-2 shrink-0">
          {update.isLiveServerUpdate && onReloadToLatest && (
            <button
              type="button"
              onClick={onReloadToLatest}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--bg-card)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Load Latest</span>
            </button>
          )}
          <button
            type="button"
            onClick={triggerDismiss}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Got It!</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
