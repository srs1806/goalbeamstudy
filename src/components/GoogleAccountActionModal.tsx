import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Globe,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Profile } from '../types/tracker';
import {
  AccountAuthResult,
  commitCurrentProfileToGoogleAccount,
  getProfileProgressSummary,
  logoutAccount,
  setCloudAuthDecisionPending,
  signInWithGoogleAccount,
} from '../utils/accountSync';

interface GoogleAccountActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Currently open local ID/profile whose progress will be synced if user creates a new Google account. */
  currentProfile?: Profile;
  /** Called once the user successfully restores or creates/links their Google account. */
  onSuccess: (result: {
    action: 'restored' | 'created';
    profile: Profile;
    token: string;
    username: string;
    displayName?: string;
    lastSyncedAt?: string;
  }) => void;
  /** Optional heading override. */
  title?: string;
  /** Optional subtitle override. */
  subtitle?: string;
  /** When opened from Settings/active profile, show summary of currently open ID. */
  showCurrentProfileSummary?: boolean;
}

type ModalStep =
  | { kind: 'choose' }
  | {
      kind: 'missing';
      token: string;
      username: string;
      displayName?: string;
    }
  | {
      kind: 'conflict';
      token: string;
      username: string;
      displayName?: string;
      existingCloudProfile: Profile;
      existingCloudLastSyncedAt?: string;
    };

function formatSyncTime(iso?: string): string {
  if (!iso) return 'Previously saved';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Previously saved';
    return d.toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Previously saved';
  }
}

export const GoogleAccountActionModal: React.FC<GoogleAccountActionModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  onSuccess,
  title = 'Continue with Google',
  subtitle = 'Choose whether to restore an already synced account or save your currently open ID to Google.',
  showCurrentProfileSummary = true,
}) => {
  const [step, setStep] = useState<ModalStep>({ kind: 'choose' });
  const [busyMode, setBusyMode] = useState<'restore' | 'create' | 'confirm-create' | 'confirm-restore' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep({ kind: 'choose' });
      setBusyMode(null);
      setError(null);
    }
  }, [isOpen]);

  const handleDismiss = async () => {
    if (busyMode) return;
    // If the user opened Google sign-in and stopped at conflict/missing without committing,
    // sign out of the uncommitted session so auto-sync doesn't hijack their local ID.
    if (step.kind === 'conflict' || step.kind === 'missing') {
      await logoutAccount().catch(() => {});
    } else {
      setCloudAuthDecisionPending(false);
    }
    setError(null);
    setStep({ kind: 'choose' });
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyMode) {
        void handleDismiss();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const localSummary = currentProfile ? getProfileProgressSummary(currentProfile) : null;

  const finishWithResult = (res: AccountAuthResult, action: 'restored' | 'created') => {
    if (!res.profile || !res.token || !res.username) {
      setError(res.error || 'Could not complete Google account sync. Please try again.');
      return;
    }
    setCloudAuthDecisionPending(false);
    onSuccess({
      action,
      profile: res.profile,
      token: res.token,
      username: res.username,
      displayName: res.displayName,
      lastSyncedAt: res.lastSyncedAt,
    });
    onClose();
  };

  const handleChooseRestore = async () => {
    if (busyMode) return;
    setError(null);
    setBusyMode('restore');
    try {
      const res = await signInWithGoogleAccount(currentProfile, { mode: 'restore' });
      if (!res.ok) {
        setError(res.error || 'Could not sign in with Google. Please try again.');
        return;
      }
      if (res.action === 'restored') {
        finishWithResult(res, 'restored');
        return;
      }
      if (res.action === 'missing' && res.token && res.username) {
        setStep({
          kind: 'missing',
          token: res.token,
          username: res.username,
          displayName: res.displayName,
        });
        return;
      }
      setError('Unexpected response from Google sync. Please try again.');
    } catch (err: any) {
      setCloudAuthDecisionPending(false);
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleChooseCreate = async () => {
    if (busyMode) return;
    setError(null);
    setBusyMode('create');
    try {
      const res = await signInWithGoogleAccount(currentProfile, { mode: 'create' });
      if (!res.ok) {
        setError(res.error || 'Could not sign in with Google. Please try again.');
        return;
      }
      if (res.action === 'created') {
        finishWithResult(res, 'created');
        return;
      }
      if (res.action === 'conflict' && res.token && res.username && res.existingCloudProfile) {
        setStep({
          kind: 'conflict',
          token: res.token,
          username: res.username,
          displayName: res.displayName,
          existingCloudProfile: res.existingCloudProfile,
          existingCloudLastSyncedAt: res.existingCloudLastSyncedAt,
        });
        return;
      }
      setError('Unexpected response from Google sync. Please try again.');
    } catch (err: any) {
      setCloudAuthDecisionPending(false);
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleConfirmSaveLocalToCloud = async () => {
    if (busyMode || !currentProfile) return;
    setError(null);
    setBusyMode('confirm-create');
    try {
      const res = await commitCurrentProfileToGoogleAccount(currentProfile);
      if (!res.ok) {
        setError(res.error || 'Could not save your current ID to Google.');
        return;
      }
      finishWithResult(res, 'created');
    } catch (err: any) {
      setCloudAuthDecisionPending(false);
      setError(err?.message || 'Could not save your current ID to Google.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleConfirmRestoreCloud = () => {
    if (step.kind !== 'conflict' || busyMode) return;
    setBusyMode('confirm-restore');
    setCloudAuthDecisionPending(false);
    onSuccess({
      action: 'restored',
      profile: step.existingCloudProfile,
      token: step.token,
      username: step.username,
      displayName: step.displayName,
      lastSyncedAt: step.existingCloudLastSyncedAt,
    });
    setBusyMode(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-account-modal-title"
      data-overlay-open="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          void handleDismiss();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="google-account-modal-title"
                className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-tight"
              >
                {step.kind === 'choose'
                  ? title
                  : step.kind === 'missing'
                    ? 'No Saved Backup Found'
                    : 'Google Account Already Has Data'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                {step.kind === 'choose'
                  ? subtitle
                  : step.kind === 'missing'
                    ? `Signed in as ${step.username}`
                    : `Signed in as ${step.username} — pick which ID to keep`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(busyMode)}
            onClick={() => void handleDismiss()}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 px-3 py-2.5 text-xs text-rose-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {step.kind === 'choose' && (
            <>
              {showCurrentProfileSummary && localSummary && (
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Currently Open ID
                    </div>
                    <div className="font-extrabold text-[var(--text-primary)] truncate">
                      {localSummary.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                    <span>{localSummary.completedChapters} Ch Done</span>
                    <span>•</span>
                    <span>{localSummary.activeSubjects} Subj</span>
                    <span>•</span>
                    <span>{localSummary.streak}d Streak</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                {/* Option 1: Restore from Google Account */}
                <button
                  type="button"
                  disabled={Boolean(busyMode)}
                  onClick={handleChooseRestore}
                  className="group w-full text-left rounded-xl p-3.5 sm:p-4 bg-[var(--bg-elevated)] hover:border-emerald-400/80 border border-[var(--border-color)] transition-all cursor-pointer disabled:opacity-60 flex items-start gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    {busyMode === 'restore' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <CloudDownload className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[var(--text-primary)]">
                        Restore from Google Account
                      </span>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-emerald-400 transition-colors shrink-0" />
                    </div>
                    <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      Already connected with Google on another device? Load your saved progress, notes, and streaks onto this device.
                    </p>
                  </div>
                </button>

                {/* Option 2: Create New Google Account */}
                <button
                  type="button"
                  disabled={Boolean(busyMode)}
                  onClick={handleChooseCreate}
                  className="group w-full text-left rounded-xl p-3.5 sm:p-4 bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] transition-all cursor-pointer disabled:opacity-60 flex items-start gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/35 text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
                    {busyMode === 'create' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <CloudUpload className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[var(--text-primary)]">
                        Create New Google Account
                      </span>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors shrink-0" />
                    </div>
                    <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      Save your currently open ID and all changes you made here into a new Google-synced account so it stays updated everywhere.
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Your local data stays safe — nothing is overwritten without your confirmation.</span>
              </div>
            </>
          )}

          {step.kind === 'missing' && (
            <div className="space-y-3.5">
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-amber-500/35 p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed flex items-start gap-2.5">
                <Cloud className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  This Google account (<strong className="text-[var(--text-primary)]">{step.username}</strong>) does not have any saved study progress yet. Would you like to create a new Google-synced account using your currently open ID?
                </span>
              </div>

              {localSummary && (
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[var(--text-primary)]">{localSummary.name}</span>
                  <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {localSummary.completedChapters} Ch Done · {localSummary.activeSubjects} Subj · {localSummary.streak}d Streak
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyMode)}
                  onClick={handleConfirmSaveLocalToCloud}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-opacity"
                >
                  {busyMode === 'confirm-create' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <CloudUpload className="w-4 h-4 shrink-0" />
                  )}
                  <span>Create Account with Current ID</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyMode)}
                  onClick={() => void handleDismiss()}
                  className="py-2.5 px-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--text-muted)] text-[var(--text-primary)] font-bold text-xs cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {step.kind === 'conflict' && (() => {
            const cloudSummary = getProfileProgressSummary(step.existingCloudProfile);
            return (
              <div className="space-y-3.5">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  We found existing study progress saved on this Google account. Choose whether to replace the cloud backup with your currently open ID or restore the saved cloud account.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {localSummary && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/50 p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                        Currently Open ID
                      </div>
                      <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                        {localSummary.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {localSummary.completedChapters} Ch Done · {localSummary.activeSubjects} Subj · {localSummary.streak}d Streak
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">On this device now</div>
                    </div>
                  )}

                  <div className="rounded-xl bg-[var(--bg-elevated)] border border-emerald-500/45 p-3 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Existing Cloud Account
                    </div>
                    <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                      {cloudSummary.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {cloudSummary.completedChapters} Ch Done · {cloudSummary.activeSubjects} Subj · {cloudSummary.streak}d Streak
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Synced: {formatSyncTime(step.existingCloudLastSyncedAt)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busyMode)}
                    onClick={handleConfirmSaveLocalToCloud}
                    className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-opacity"
                  >
                    {busyMode === 'confirm-create' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <CloudUpload className="w-4 h-4 shrink-0" />
                    )}
                    <span>Sync &amp; Save Currently Open ID to Google</span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(busyMode)}
                    onClick={handleConfirmRestoreCloud}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 disabled:opacity-60 text-emerald-400 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {busyMode === 'confirm-restore' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>Restore Existing Cloud Account Instead</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
