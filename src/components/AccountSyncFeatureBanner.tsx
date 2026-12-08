import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, CheckCircle2, X, Loader2, AlertCircle } from 'lucide-react';
import { Profile } from '../types/tracker';
import { connectOrCreateAccount } from '../utils/accountSync';
import logoImg256 from '../assets/logo-256.png';

interface AccountSyncFeatureBannerProps {
  profile: Profile;
  visible: boolean;
  onConnected: (
    cloudProfile: Profile,
    authInfo: { token: string; username: string }
  ) => void;
  onDismiss: () => void;
}

export const AccountSyncFeatureBanner: React.FC<AccountSyncFeatureBannerProps> = ({
  profile,
  visible,
  onConnected,
  onDismiss,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!visible) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await connectOrCreateAccount(username, password, profile);
      if (!res.ok || !res.profile || !res.username) {
        setError(res.error || 'Could not save username and password.');
        return;
      }
      setSavedNotice(
        res.action === 'restored'
          ? `Restored & synced @${res.username} ✓`
          : `Saved! Use @${res.username} on any device ✓`
      );
      setPassword('');
      window.setTimeout(() => {
        onConnected(res.profile!, {
          token: res.token || '',
          username: res.username!,
        });
      }, 900);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="account-sync-banner-title"
      className="fixed bottom-[78px] sm:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-[95] sm:w-[400px] rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-xl border border-emerald-500/50 shadow-2xl overflow-hidden text-[var(--text-primary)] toaster-grade-enter"
    >
      <div
        aria-hidden="true"
        className="relative h-1 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-500 overflow-hidden"
      >
        <div className="toaster-accent-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
      </div>
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={logoImg256}
                alt="Goalbeam"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                <KeyRound className="w-3 h-3 shrink-0" />
                <span>New Feature Added 🔐</span>
              </div>
              <h3
                id="account-sync-banner-title"
                className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-snug"
              >
                Write Your Username &amp; Password
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Remind me later"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] leading-snug">
          Keep all your progress safe &amp; open your exact same account on any device.
        </p>

        {savedNotice ? (
          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Username (e.g. aarav_10)"
                autoComplete="username"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-emerald-400 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
              />
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Password (min 4)"
                  autoComplete="new-password"
                  className="w-full pl-3 pr-9 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-emerald-400 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-[11px] text-rose-300 font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Later
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Save &amp; Sync Account</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
