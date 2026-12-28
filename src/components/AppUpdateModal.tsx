import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  RefreshCw,
  X,
  CheckCircle2,
  Sparkles,
  Clock,
} from 'lucide-react';
import { PendingAppUpdateSummary, AppUpdateChangeItem } from '../data/appUpdates';
import { getAppAssetUrl } from '../utils/seoMetadata';
import logoImg256 from '../assets/logo-256.png';

interface AppUpdateModalProps {
  update: PendingAppUpdateSummary | null;
  onCrossDismiss: (item: AppUpdateChangeItem) => void;
  onLater: (item: AppUpdateChangeItem) => void;
  onOpenChangeTarget: (item: AppUpdateChangeItem) => void;
  onReloadToLatest?: () => void;
  onOpenHistory?: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  update,
  onCrossDismiss,
  onLater,
  onOpenChangeTarget,
  onReloadToLatest,
  onOpenHistory,
}) => {
  const activeItem = update?.changes?.[0] ?? null;
  const [closingAction, setClosingAction] = useState<'cross' | 'later' | 'open' | null>(null);

  useEffect(() => {
    setClosingAction(null);
  }, [activeItem?.id, update?.latestVersion]);

  if (!update || !activeItem) {
    return null;
  }

  const totalPending = update.changes.length;
  const canOpenTarget = Boolean(
    activeItem.actionScreen || activeItem.customAction || activeItem.scope === 'form-change'
  );

  const resolveDefaultLabel = (item: AppUpdateChangeItem): string => {
    if (item.actionLabel) return item.actionLabel;
    if (item.scope === 'form-change') return 'Update Form';
    return 'Try Feature';
  };

  const runExitAndDispatch = (
    kind: 'cross' | 'later' | 'open',
    callback: () => void,
    delayMs = 185
  ) => {
    if (closingAction) return;
    setClosingAction(kind);
    window.setTimeout(() => {
      callback();
    }, delayMs);
  };

  return (
    <aside
      key={activeItem.id}
      role="status"
      aria-live="polite"
      aria-labelledby="app-update-toaster-title"
      className="fixed bottom-[calc(82px+env(safe-area-inset-bottom))] sm:bottom-[86px] right-3 left-3 sm:left-auto sm:right-5 z-[126] sm:w-[392px] pointer-events-none"
    >
      <div
        className={`pointer-events-auto relative w-full rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-xl border border-[var(--accent-primary)]/45 shadow-[0_18px_45px_-10px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col text-[var(--text-primary)] ${
          closingAction ? 'toaster-grade-exit' : 'toaster-grade-enter'
        }`}
      >
        {/* Toaster Top Accent Bar + Shimmer */}
        <div
          aria-hidden="true"
          className="relative h-1 w-full bg-gradient-to-r from-[var(--accent-primary)] via-emerald-400 to-amber-400 overflow-hidden shrink-0"
        >
          <div className="toaster-accent-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
        </div>

        {/* Single-Feature Header */}
        <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)]/75 border-b border-[var(--border-color)] flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={getAppAssetUrl('logo.png')}
                alt="Goalbeam Logo"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== logoImg256) target.src = logoImg256;
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[var(--accent-primary)] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>
                  {activeItem.scope === 'form-change' ? 'Form Update' : 'New Feature'}
                </span>
                {totalPending > 1 && (
                  <span className="text-[var(--text-muted)]">· 1 of {totalPending}</span>
                )}
              </div>
              <h2
                id="app-update-toaster-title"
                className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-snug truncate"
              >
                {activeItem.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(closingAction)}
            onClick={() => runExitAndDispatch('cross', () => onCrossDismiss(activeItem))}
            title="Not interested — dismiss this feature"
            aria-label="Not interested — dismiss this feature"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/80 hover:border-rose-400 transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Single Feature Description Body */}
        <div className="p-3.5">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center text-lg shrink-0 shadow-sm"
            >
              {activeItem.emoji || (activeItem.scope === 'form-change' ? '📝' : '✨')}
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words flex-1">
              {activeItem.description}
            </p>
          </div>
        </div>

        {/* Action Footer: Later (show next refresh/open) vs Open/Got It */}
        <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)]/85 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={Boolean(closingAction)}
              onClick={() => runExitAndDispatch('later', () => onLater(activeItem))}
              title="Show again next time you open or refresh"
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" strokeWidth={1.75} />
              <span>Later</span>
            </button>

            {onOpenHistory && (
              <button
                type="button"
                disabled={Boolean(closingAction)}
                onClick={onOpenHistory}
                title="View full update history"
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>All Updates</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {update.isLiveServerUpdate && onReloadToLatest && (
              <button
                type="button"
                disabled={Boolean(closingAction)}
                onClick={onReloadToLatest}
                title="Load latest website version"
                aria-label="Load latest website version"
                className="min-w-[38px] min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] hover:border-blue-400 border border-blue-500/65 text-[var(--text-primary)] font-bold text-[11px] flex items-center justify-center cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-400" strokeWidth={1.75} />
              </button>
            )}

            {canOpenTarget ? (
              <button
                type="button"
                disabled={Boolean(closingAction)}
                onClick={() =>
                  runExitAndDispatch('open', () => onOpenChangeTarget(activeItem), 150)
                }
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-blue-400 text-[var(--text-inverse)] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
              >
                <span>{resolveDefaultLabel(activeItem)}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(closingAction)}
                onClick={() =>
                  runExitAndDispatch('cross', () => onCrossDismiss(activeItem))
                }
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-emerald-400 text-[var(--text-inverse)] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Got It</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
