import React, { useEffect, useRef, useState } from 'react';
import { Download, CheckCircle2, Sparkles } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { IconFrame } from './ui/IconFrame';

interface PWAInstallButtonProps {
  variant?: 'header-mobile' | 'header-desktop' | 'banner' | 'card' | 'footer';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'banner',
  className = '',
}) => {
  const {
    isInstallable,
    isInstalled,
    isInIframe,
    offlineReady,
    isPreparingOffline,
    install,
    prepareOfflineEverything,
  } = usePWAInstall();

  const [statusHint, setStatusHint] = useState<string | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  const flashHint = (msg: string) => {
    setStatusHint(msg);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => setStatusHint(null), 3500);
  };

  const handleActionClick = async () => {
    const accepted = await install();
    if (accepted) {
      setStatusHint(null);
      return;
    }
    if (!isInstallable) {
      flashHint(
        isInIframe
          ? 'Open app in browser tab to install'
          : 'Install prompt unavailable here'
      );
    }
  };

  const handlePrepareOffline = async () => {
    const ok = await prepareOfflineEverything();
    flashHint(ok ? 'Offline cache updated' : 'Saved locally');
  };

  if (isInstalled && variant !== 'card' && variant !== 'banner') {
    return null;
  }

  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={isInstalled ? handlePrepareOffline : handleActionClick}
        className={`group w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 text-left cursor-pointer transition-all flex items-center justify-between gap-2.5 ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <IconFrame icon={isInstalled ? CheckCircle2 : Download} size="md" tone="emerald" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--text-primary)] truncate">
              {isInstalled ? 'Installed as Offline App' : 'Install App (Mobile & Desktop)'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {statusHint
                ? statusHint
                : isInstalled
                ? isPreparingOffline
                  ? 'Refreshing offline cache...'
                  : offlineReady
                  ? 'Offline ready · Tap to refresh cache'
                  : 'Running standalone · Tap to sync offline cache'
                : 'Tap to install directly on your device'}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-semibold text-[var(--status-green)] whitespace-nowrap shrink-0 flex items-center gap-1">
          {isInstalled ? (
            <>
              <Sparkles className="w-3 h-3" strokeWidth={1.65} />
              <span>Sync</span>
            </>
          ) : (
            'Install'
          )}
        </span>
      </button>
    );
  }

  if (variant === 'footer') {
    return (
      <button
        type="button"
        onClick={handleActionClick}
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-blue-500/65 text-[var(--text-primary)] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${className}`}
        title={statusHint || 'Install Goalbeam App on Mobile or Desktop'}
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
        <span>{statusHint || 'Install App'}</span>
      </button>
    );
  }

  if (variant === 'header-mobile') {
    return (
      <button
        type="button"
        onClick={handleActionClick}
        className={`min-w-[32px] min-h-[34px] inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[11px] font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer leading-none whitespace-nowrap ${className}`}
        title={statusHint || 'Install Goalbeam App'}
        aria-label={statusHint || 'Install Goalbeam App'}
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
        <span className="max-[359px]:hidden">{statusHint ? 'Browser' : 'App'}</span>
      </button>
    );
  }

  if (variant === 'banner') {
    return (
      <button
        type="button"
        onClick={isInstalled ? handlePrepareOffline : handleActionClick}
        className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
          isInstalled
            ? 'bg-[var(--bg-elevated)] border-[var(--status-green-border)] text-[var(--status-green)] hover:border-[var(--status-green)]'
            : 'bg-[var(--accent-primary)] hover:opacity-90 border-[var(--accent-primary)] text-[var(--text-inverse)]'
        } ${className}`}
        title={
          statusHint ||
          (isInstalled
            ? 'Installed as Offline App · Tap to refresh offline cache'
            : 'Install Goalbeam App directly on your device')
        }
      >
        {isInstalled ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{statusHint || (isPreparingOffline ? 'Syncing Offline...' : 'Installed · Offline Ready')}</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{statusHint || 'Install App'}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleActionClick}
      className={`group min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${className}`}
      title={statusHint || 'Install Goalbeam App directly on Desktop or Mobile'}
    >
      <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
      <span>{statusHint || 'Install App'}</span>
    </button>
  );
};
