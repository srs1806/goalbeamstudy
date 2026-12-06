import React, { useState } from 'react';
import { BellRing, CheckCircle2, Eye, ChevronDown, X } from 'lucide-react';
import { getNotificationPermission } from '../utils/notifications';

interface DailyNotificationBannerProps {
  visible: boolean;
  onTurnOnNotification: () => Promise<void>;
  onPreviewNotification: () => Promise<void>;
}

export const DailyNotificationBanner: React.FC<DailyNotificationBannerProps> = ({
  visible,
  onTurnOnNotification,
  onPreviewNotification,
}) => {
  const [collapsedToBadge, setCollapsedToBadge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justEnabled, setJustEnabled] = useState(false);
  const [blockedHint, setBlockedHint] = useState(false);

  if (!visible && !justEnabled) return null;

  const handleEnableClick = async () => {
    if (busy) return;
    setBusy(true);
    setBlockedHint(false);
    try {
      await onTurnOnNotification();
      const perm = getNotificationPermission();
      if (perm === 'denied') {
        setBlockedHint(true);
      } else {
        setJustEnabled(true);
        window.setTimeout(() => {
          setJustEnabled(false);
        }, 2600);
      }
    } finally {
      setBusy(false);
    }
  };

  if (justEnabled) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-[var(--bg-card)] border border-emerald-500/60 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 text-[var(--text-primary)] animate-in slide-in-from-top-5 fade-in duration-300"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-emerald-400 truncate">
              Daily Target Notifications Turned On!
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              You will get daily study target updates automatically.
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (collapsedToBadge) {
    return (
      <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-[55] animate-in slide-in-from-top-4 fade-in duration-200">
        <button
          type="button"
          onClick={() => setCollapsedToBadge(false)}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--bg-card)]/95 backdrop-blur-md border border-[var(--accent-primary)]/60 hover:border-[var(--accent-primary)] shadow-lg text-xs font-bold text-[var(--text-primary)] flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap"
        >
          <BellRing className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
          <span>Turn On Notification</span>
          <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Daily target notification prompt"
      className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[55] w-[calc(100%-1.25rem)] max-w-lg rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-md border border-[var(--accent-primary)]/50 shadow-2xl overflow-hidden text-[var(--text-primary)] animate-in slide-in-from-top-6 fade-in duration-300"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-amber-400 via-[var(--accent-primary)] to-emerald-400"
      />
      <div className="p-3 sm:px-4 sm:py-3 space-y-2">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-tight truncate">
                Turn On Daily Target Notification 🔔
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug truncate mt-0.5">
                Get daily chapter targets, streak goals &amp; exam reminders.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void onPreviewNotification()}
              title="Preview daily target notification"
              aria-label="Preview daily target notification"
              className="hidden sm:inline-flex min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] font-bold items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleEnableClick}
              className="min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-[11px] sm:text-xs inline-flex items-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap shrink-0"
            >
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span>{busy ? 'Enabling...' : 'Turn On'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCollapsedToBadge(true)}
              aria-label="Minimize notification banner"
              className="min-w-[34px] min-h-[38px] rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {blockedHint && (
          <p className="text-[11px] text-amber-300 font-medium leading-snug bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
            Browser alerts are currently blocked in site permissions. Tap the lock icon in your address bar to allow notifications, or use Preview anytime.
          </p>
        )}
      </div>
    </div>
  );
};
