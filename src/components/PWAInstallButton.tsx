import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Smartphone,
  Monitor,
  CheckCircle2,
  X,
  Share,
  Wifi,
  HardDriveDownload,
  MoreVertical,
  Sparkles,
} from 'lucide-react';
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
    isIOS,
    isMobile,
    isInIframe,
    offlineReady,
    isPreparingOffline,
    install,
    prepareOfflineEverything,
  } = usePWAInstall();

  const [showGuideModal, setShowGuideModal] = useState(false);
  const [offlineFeedback, setOfflineFeedback] = useState<string | null>(null);

  const handleActionClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const handlePrepareOffline = async () => {
    const ok = await prepareOfflineEverything();
    setOfflineFeedback(
      ok
        ? 'Offline bundle cached! Your chapters, focus garden, quizzes & tracker work offline.'
        : 'Saved locally. Open once outside preview to finish full offline caching.'
    );
  };

  if (isInstalled && variant !== 'card' && variant !== 'banner') {
    return null;
  }

  const modalNode =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-modal-title"
            className="fixed inset-0 z-[1050] bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[var(--bg-card)] border-t sm:border border-[var(--border-color)] text-[var(--text-primary)] animate-in slide-in-from-bottom sm:zoom-in-95 pb-[env(safe-area-inset-bottom)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pt-2.5 sm:hidden">
                <div className="w-10 h-1 rounded-full bg-[var(--border-color)] mx-auto" />
              </div>

              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IconFrame icon={Download} size="md" tone="emerald" />
                  <div className="min-w-0">
                    <h3
                      id="pwa-install-modal-title"
                      className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate"
                    >
                      Install <span className="brand-wordmark">GOALBEAM</span> App
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      Add to Home Screen &amp; Desktop · Works Offline
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Close install dialog"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-4 sm:p-5 space-y-3.5 text-xs">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setShowGuideModal(false);
                    }}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity"
                  >
                    <Download className="w-4 h-4" strokeWidth={1.75} />
                    <span>Install GOALBEAM Now (1-Tap App Setup)</span>
                  </button>
                )}

                {isInIframe && !isInstallable && (
                  <div className="p-3 rounded-xl bg-[var(--status-amber-bg)] border border-[var(--status-amber-border)] text-[var(--text-primary)] leading-relaxed font-medium">
                    Open Goalbeam directly in its own browser tab (Chrome, Edge, or Safari) so your device shows the native <strong>Install / Add to Home Screen</strong> prompt.
                  </div>
                )}

                {isIOS ? (
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                    <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                      <IconFrame icon={Smartphone} size="sm" tone="accent" />
                      <span>iPhone &amp; iPad (Safari)</span>
                    </div>
                    <ol className="space-y-1.5 text-[var(--text-secondary)] list-decimal pl-4 leading-relaxed">
                      <li>
                        Tap the <strong className="inline-flex items-center gap-1 text-[var(--text-primary)]"><Share className="w-3 h-3 text-[var(--accent-primary)]" strokeWidth={1.75} /> Share</strong> button in Safari&apos;s toolbar.
                      </li>
                      <li>
                        Scroll down and tap <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
                      </li>
                      <li>
                        Tap <strong className="text-[var(--text-primary)]">Add</strong> — Goalbeam launches as a full-screen offline app from your home screen.
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {isMobile ? (
                      <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                        <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                          <IconFrame icon={Smartphone} size="sm" tone="emerald" />
                          <span>Android Phone / Tablet (Chrome or Edge)</span>
                        </div>
                        <ol className="space-y-1.5 text-[var(--text-secondary)] list-decimal pl-4 leading-relaxed">
                          <li>
                            Tap the browser menu <strong className="inline-flex items-center text-[var(--text-primary)]"><MoreVertical className="w-3 h-3" strokeWidth={1.75} /> (3 dots)</strong> at top-right.
                          </li>
                          <li>
                            Tap <strong className="text-[var(--text-primary)]">Add to Home screen</strong> → <strong className="text-[var(--text-primary)]">Install app</strong>.
                          </li>
                          <li>
                            The Goalbeam icon appears on your Home Screen and launches standalone!
                          </li>
                        </ol>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                        <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                          <IconFrame icon={Monitor} size="sm" tone="accent" />
                          <span>Desktop &amp; Laptop (Chrome / Edge / Brave)</span>
                        </div>
                        <ol className="space-y-1.5 text-[var(--text-secondary)] list-decimal pl-4 leading-relaxed">
                          <li>
                            Click the <strong className="text-[var(--text-primary)]">Install (⊕ / Monitor)</strong> icon on the right side of the browser address bar, or open <strong className="text-[var(--text-primary)]">⋮ Menu → Cast, save, and share → Install page as app</strong>.
                          </li>
                          <li>
                            Click <strong className="text-[var(--text-primary)]">Install</strong> to pin Goalbeam to your Desktop, Start Menu, or Dock as a standalone app.
                          </li>
                        </ol>
                      </div>
                    )}
                  </div>
                )}

                {/* Offline-Everything Verification Control */}
                <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                      <Wifi className="w-4 h-4 text-[var(--status-green)] shrink-0" strokeWidth={1.65} />
                      <span>Full Offline Study Package</span>
                    </div>
                    {offlineReady && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[var(--status-green)]">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Ready</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    Once downloaded or cached, all 54 subjects, chapter trackers, timetables, 10-MCQ bank &amp; 3D Focus Garden run offline with zero internet required.
                  </p>
                  <button
                    type="button"
                    onClick={handlePrepareOffline}
                    disabled={isPreparingOffline}
                    className="w-full min-h-[44px] sm:min-h-[38px] py-2 px-3 rounded-xl bg-[var(--bg-card)] hover:border-[var(--status-green)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <HardDriveDownload className="w-3.5 h-3.5 text-[var(--status-green)] shrink-0" strokeWidth={1.65} />
                    <span>
                      {isPreparingOffline
                        ? 'Downloading Offline Assets...'
                        : offlineReady
                        ? 'Refresh Offline Cache'
                        : 'Download App Files for Offline Use'}
                    </span>
                  </button>
                  {offlineFeedback && (
                    <p className="text-[11px] text-[var(--status-green)] font-medium leading-snug">
                      {offlineFeedback}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={isInstalled ? handlePrepareOffline : handleActionClick}
          className={`group w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 text-left cursor-pointer transition-all flex items-center justify-between gap-2.5 ${className}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <IconFrame icon={isInstalled ? CheckCircle2 : Download} size="md" tone="emerald" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                {isInstalled ? 'Installed as Offline App' : 'Download App (Mobile & Desktop)'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {isInstalled
                  ? isPreparingOffline
                    ? 'Refreshing offline cache...'
                    : offlineReady
                    ? 'Offline everything active · Tap to refresh cache'
                    : 'Running standalone · Tap to sync offline cache'
                  : 'Add to Home Screen or Desktop & study offline'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[var(--status-green)] whitespace-nowrap shrink-0 flex items-center gap-1">
            {isInstalled ? (
              <>
                <Sparkles className="w-3 h-3" strokeWidth={1.65} />
                <span>Sync</span>
              </>
            ) : isInstallable ? (
              'Install'
            ) : (
              'Get App'
            )}
          </span>
        </button>
        {modalNode}
      </>
    );
  }

  if (variant === 'footer') {
    return (
      <>
        <button
          type="button"
          onClick={handleActionClick}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${className}`}
          title="Install Goalbeam App on Mobile or Desktop for Offline Use"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
          <span>Install Offline App</span>
        </button>
        {modalNode}
      </>
    );
  }

  if (variant === 'header-mobile') {
    return (
      <>
        <button
          type="button"
          onClick={handleActionClick}
          className={`min-h-[36px] inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer leading-none whitespace-nowrap ${className}`}
          title="Install App to Home Screen & Offline"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
          <span>App</span>
        </button>
        {modalNode}
      </>
    );
  }

  if (variant === 'banner') {
    return (
      <>
        <button
          type="button"
          onClick={isInstalled ? handlePrepareOffline : handleActionClick}
          className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            isInstalled
              ? 'bg-[var(--bg-elevated)] border-[var(--status-green-border)] text-[var(--status-green)] hover:border-[var(--status-green)]'
              : 'bg-[var(--accent-primary)] hover:opacity-90 border-[var(--accent-primary)] text-[var(--text-inverse)]'
          } ${className}`}
          title={
            isInstalled
              ? 'Installed as Offline App · Tap to refresh offline cache'
              : 'Install Goalbeam App on Mobile or Desktop for Offline Use'
          }
        >
          {isInstalled ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{isPreparingOffline ? 'Syncing Offline...' : 'Installed · Offline Ready'}</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{isInstallable ? 'Install App (Free)' : 'Install App'}</span>
            </>
          )}
        </button>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleActionClick}
        className={`group min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${className}`}
        title="Install Goalbeam as an Offline App on Desktop or Mobile"
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.65} />
        <span>Install App</span>
      </button>
      {modalNode}
    </>
  );
};
