import React from 'react';
import { Sparkles, ClipboardEdit, ArrowRight, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import { PendingAppUpdateSummary, AppUpdateChangeItem } from '../data/appUpdates';
import { IconFrame } from './ui/IconFrame';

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

  const hasFormChange = update.changes.some((c) => c.scope === 'form-change');
  const hasNewFeature = update.changes.some((c) => c.scope === 'new-feature');

  const headerSubtitle =
    hasFormChange && hasNewFeature
      ? 'Form Updates & New Features Added'
      : hasFormChange
      ? 'Setup Form Updated'
      : 'New Feature Added';

  const resolveDefaultLabel = (item: AppUpdateChangeItem): string => {
    if (item.actionLabel) return item.actionLabel;
    if (item.scope === 'form-change') return 'Review Form (Keep Progress)';
    return 'Explore Feature';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-modal-title"
      className="fixed inset-0 z-[126] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-hidden animate-in fade-in duration-200"
    >
      <div className="relative w-full sm:max-w-xl max-h-[92dvh] rounded-t-2xl sm:rounded-2xl bg-[var(--bg-card)] border-t sm:border border-[var(--border-color)] overflow-hidden flex flex-col text-[var(--text-primary)]">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[var(--bg-elevated)]/60 border-b border-[var(--border-color)] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <IconFrame icon={Sparkles} size="md" tone="accent" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--accent-primary)] uppercase tracking-wider">
                  {headerSubtitle}
                </span>
                <span aria-hidden="true">·</span>
                <span>v{update.latestVersion}</span>
              </div>
              <h2
                id="app-update-modal-title"
                className="text-base sm:text-lg font-bold text-[var(--text-primary)] mt-1 leading-snug break-words tracking-tight"
              >
                {update.headline}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close update screen"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Qualifying Changes List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-3">
          {update.changes.map((item) => {
            const isForm = item.scope === 'form-change';
            const canOpenTarget = Boolean(item.actionScreen || isForm);

            return (
              <div
                key={item.id}
                className="group p-4 rounded-xl border border-[var(--border-color)] hover:border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <IconFrame
                    icon={isForm ? ClipboardEdit : Sparkles}
                    size="sm"
                    tone={isForm ? 'amber' : 'accent'}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] font-mono font-medium uppercase tracking-wider text-[var(--text-muted)]">
                      {isForm ? 'Form Update' : 'New Feature'}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] leading-snug break-words">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                      {item.description}
                    </p>
                  </div>
                </div>

                {canOpenTarget && (
                  <div className="mt-3 pt-3 border-t border-[var(--border-color)] flex justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenChangeTarget(item)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-opacity"
                    >
                      <span>{resolveDefaultLabel(item)}</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
          {update.isLiveServerUpdate && onReloadToLatest && (
            <button
              type="button"
              onClick={onReloadToLatest}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--bg-card)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Refresh to Load Update</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity"
          >
            <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
            <span>Got It, Continue</span>
          </button>
        </div>
      </div>
    </div>
  );
};
