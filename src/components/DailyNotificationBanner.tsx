import React, { useEffect, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Eye, X } from 'lucide-react';
import { getNotificationPermission } from '../utils/notifications';

interface DailyNotificationBannerProps {
  visible: boolean;
  onTurnOnNotification: () => Promise<void>;
  onPreviewNotification: () => Promise<void>;
  onDismiss: () => void;
}

const AUTO_HIDE_MS = 18000;

export const DailyNotificationBanner: React.FC<DailyNotificationBannerProps> = ({
  visible,
  onTurnOnNotification,
  onPreviewNotification,
  onDismiss,
}) => {
  const [busy, setBusy] = useState(false);
  const [justEnabled, setJustEnabled] = useState(false);
  const [blockedHint, setBlockedHint] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const autoHideTimerRef = useRef<number | null>(null);
  const confirmationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!visible || busy || justEnabled || isInteracting) {
      if (autoHideTimerRef.current !== null) {
        window.clearTimeout(autoHideTimerRef.current);
        autoHideTimerRef.current = null;
      }
      return;
    }

    autoHideTimerRef.current = window.setTimeout(() => {
      onDismiss();
    }, AUTO_HIDE_MS);

    return () => {
      if (autoHideTimerRef.current !== null) {
        window.clearTimeout(autoHideTimerRef.current);
        autoHideTimerRef.current = null;
      }
    };
  }, [visible, busy, justEnabled, isInteracting, onDismiss]);

  useEffect(() => {
    return () => {
      if (confirmationTimerRef.current !== null) {
        window.clearTimeout(confirmationTimerRef.current);
      }
    };
  }, []);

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
        confirmationTimerRef.current = window.setTimeout(() => {
          setJustEnabled(false);
          onDismiss();
        }, 2400);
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
              Device Notifications Turned On!
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              Alerts arrive on your device bar at 5 AM, 12 PM, 4 PM &amp; 9 PM.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Daily target device notification prompt"
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocusCapture={() => setIsInteracting(true)}
      onBlurCapture={() => setIsInteracting(false)}
      className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[55] w-[calc(100%-1.25rem)] max-w-xl rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-md border border-[var(--accent-primary)]/50 shadow-2xl overflow-hidden text-[var(--text-primary)] animate-in slide-in-from-top-6 fade-in duration-300"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-amber-400 via-[var(--accent-primary)] to-emerald-400"
      />
      <div className="p-3 sm:px-4 sm:py-3 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-tight break-words">
                Turn On Device Notifications 🔔
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug break-words mt-0.5">
                Daily target alerts go to your device bar at 5 AM, 12 PM, 4 PM &amp; 9 PM.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void onPreviewNotification()}
              title="Preview how notifications appear on Mobile, Tablet & Desktop"
              aria-label="Preview daily target notification"
              className="inline-flex min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] sm:text-xs font-bold items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleEnableClick}
              className="min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-emerald-400 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-[11px] sm:text-xs inline-flex items-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap shrink-0"
            >
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span>{busy ? 'Enabling...' : 'Turn On'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification banner"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/80 hover:border-rose-400 text-rose-400 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {blockedHint && (
          <p className="text-[11px] text-amber-300 font-medium leading-snug bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
            Device notifications are blocked in site permissions. Allow notifications from your browser lock icon, or watch the silent Preview anytime.
          </p>
        )}
      </div>
    </div>
  );
};
