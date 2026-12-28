import React, { useState } from 'react';
import { Cloud, CheckCircle2, X, Loader2, AlertCircle, Globe } from 'lucide-react';
import { Profile } from '../types/tracker';
import { signInWithGoogleAccount } from '../utils/accountSync';
import logoImg256 from '../assets/logo-256.png';

interface AccountSyncFeatureBannerProps {
  profile: Profile;
  visible: boolean;
  onConnected: (
    cloudProfile: Profile,
    authInfo: { token: string; username: string }
  ) => void;
  onDismiss: () => void;
  onDismissForever?: () => void;
}

export const AccountSyncFeatureBanner: React.FC<AccountSyncFeatureBannerProps> = ({
  profile,
  visible,
  onConnected,
  onDismiss,
  onDismissForever,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  React.useEffect(() => {
    if (visible) setIsClosing(false);
  }, [visible]);

  if (!visible) return null;

  const triggerExit = (cb: () => void) => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(cb, 185);
  };

  const handleGoogleConnect = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await signInWithGoogleAccount(profile);
      if (!res.ok || !res.profile || !res.username) {
        setError(res.error || 'Could not connect Google account.');
        return;
      }
      setSavedNotice(
        res.action === 'restored'
          ? `Restored & live syncing ${res.username} ✓`
          : `Live Google sync active for ${res.username} ✓`
      );
      window.setTimeout(() => {
        onConnected(res.profile!, {
          token: res.token || '',
          username: res.username!,
        });
      }, 900);
    } catch (err: any) {
      setError(err?.message || 'Could not connect Google account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="account-sync-banner-title"
      className={`fixed bottom-[calc(82px+env(safe-area-inset-bottom))] sm:bottom-[86px] right-3 left-3 sm:left-auto sm:right-5 z-[95] sm:w-[400px] rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-xl border border-[var(--border-color)] shadow-2xl overflow-hidden text-[var(--text-primary)] ${
        isClosing ? 'toaster-grade-exit' : 'toaster-grade-enter'
      }`}
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-[var(--accent-primary)]"
      />
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={logoImg256}
                alt="Goalbeam"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                <Cloud className="w-3 h-3 shrink-0" />
                <span>Live Cross-Device Sync</span>
              </div>
              <h3
                id="account-sync-banner-title"
                className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-snug"
              >
                Sync Automatically with Google
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={isClosing}
            onClick={() => triggerExit(onDismissForever || onDismiss)}
            title="Not interested — dismiss"
            aria-label="Not interested — dismiss"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/80 hover:border-rose-400 text-rose-400 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] leading-snug">
          Sign in with Google once — any updates you make automatically sync live on every other device using that same Google account.
        </p>

        {savedNotice ? (
          <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {error && (
              <div className="text-[11px] text-rose-400 font-semibold flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                disabled={isClosing}
                onClick={() => triggerExit(onDismiss)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--border-color)] border border-blue-500/65 hover:border-blue-400 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                Later
              </button>
              <button
                type="button"
                disabled={busy || isClosing}
                onClick={handleGoogleConnect}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-emerald-400 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-opacity"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Continue with Google</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
