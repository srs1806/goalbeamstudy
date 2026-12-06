import React from 'react';
import { ArrowRight, RefreshCw, X, CheckCircle2, Sparkles } from 'lucide-react';
import { PendingAppUpdateSummary, AppUpdateChangeItem } from '../data/appUpdates';
import logoImg256 from '../assets/logo-256.png';

interface AppUpdateModalProps {
  update: PendingAppUpdateSummary | null;
  onDismiss: () => void;
  onOpenChangeTarget: (item: AppUpdateChangeItem) => void;
  onReloadToLatest?: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  update,
  onDismiss,
  onOpenChangeTarget,
  onReloadToLatest,
}) => {
  if (!update || !update.changes || update.changes.length === 0) {
    return null;
  }

  const resolveDefaultLabel = (item: AppUpdateChangeItem): string => {
    if (item.actionLabel) return item.actionLabel;
    if (item.scope === 'form-change') return 'Update Form';
    return 'Try Feature';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-modal-title"
      className="fixed inset-0 z-[126] bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-hidden animate-in fade-in duration-300"
    >
      <div className="relative w-full sm:max-w-lg max-h-[90dvh] rounded-t-2xl sm:rounded-2xl bg-[var(--bg-card)] border-t sm:border border-[var(--accent-primary)]/40 shadow-2xl overflow-hidden flex flex-col text-[var(--text-primary)] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300">
        {/* Top Accent Ribbon */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[var(--accent-primary)] via-emerald-400 to-amber-400 shrink-0"
        />

        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Crisp Brand Header with Official Logo */}
        <div className="px-4 sm:px-5 py-3.5 bg-[var(--bg-elevated)]/70 border-b border-[var(--border-color)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 shadow-md overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={logoImg256}
                alt="Goalbeam Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--accent-primary)] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>What&apos;s New · v{update.latestVersion}</span>
              </div>
              <h2
                id="app-update-modal-title"
                className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-snug truncate"
              >
                {update.headline}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close update banner"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Short, Crisp Graphic Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {update.changes.map((item) => {
            const canOpenTarget = Boolean(item.actionScreen || item.customAction || item.scope === 'form-change');

            return (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-[var(--border-color)] hover:border-[var(--accent-primary)]/50 bg-[var(--bg-elevated)]/45 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    aria-hidden="true"
                    className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-xl shrink-0 shadow-sm"
                  >
                    {item.emoji || (item.scope === 'form-change' ? '📝' : '✨')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug break-words">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] leading-snug break-words mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                {canOpenTarget && (
                  <button
                    type="button"
                    onClick={() => onOpenChangeTarget(item)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-opacity whitespace-nowrap shrink-0"
                  >
                    <span>{resolveDefaultLabel(item)}</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Clean Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 shrink-0">
          {update.isLiveServerUpdate && onReloadToLatest && (
            <button
              type="button"
              onClick={onReloadToLatest}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--bg-card)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Load Latest Update</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
            <span>Got It!</span>
          </button>
        </div>
      </div>
    </div>
  );
};
