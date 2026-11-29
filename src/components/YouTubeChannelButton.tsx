import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Youtube, CheckCircle2, ExternalLink, Lock, X, ShieldCheck } from 'lucide-react';
import { IconFrame } from './ui/IconFrame';

export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@TrendzOfShahid';
export const YOUTUBE_SUB_CONFIRM_URL = 'https://www.youtube.com/@TrendzOfShahid?sub_confirmation=1';
const YT_SUB_STORAGE_KEY = 'aura_yt_subscribed_trendzofshahid';

interface YouTubeChannelButtonProps {
  variant?: 'footer' | 'card' | 'guide' | 'header';
  compact?: boolean;
  className?: string;
}

export const YouTubeChannelButton: React.FC<YouTubeChannelButtonProps> = ({
  variant = 'footer',
  compact = false,
  className = '',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasOpenedConfirmLink, setHasOpenedConfirmLink] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(YT_SUB_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncStatus = () => {
      try {
        setIsSubscribed(localStorage.getItem(YT_SUB_STORAGE_KEY) === 'true');
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('aura:yt-sub-updated', syncStatus);
    return () => window.removeEventListener('aura:yt-sub-updated', syncStatus);
  }, []);

  const handleTriggerClick = () => {
    setIsModalOpen(true);
  };

  const handleConfirmSubscription = () => {
    if (!hasOpenedConfirmLink) return;
    try {
      localStorage.setItem(YT_SUB_STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setIsSubscribed(true);
    window.dispatchEvent(new CustomEvent('aura:yt-sub-updated'));
    setIsModalOpen(false);
  };

  const modalContent =
    isModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="yt-subscribe-modal-title"
            className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setIsModalOpen(false)}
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
                  <IconFrame icon={Youtube} size="md" tone="rose" />
                  <div className="min-w-0">
                    <h3
                      id="yt-subscribe-modal-title"
                      className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate"
                    >
                      @TrendzOfShahid on YouTube
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Official Creator Channel · Subscribe Confirmation
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close YouTube confirmation dialog"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4">
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  To visit <strong className="text-[var(--text-primary)]">@TrendzOfShahid</strong>, open the official YouTube subscription confirmation link below and confirm your subscription.
                </p>

                {/* Step 1: Mandatory Confirmation Link (?sub_confirmation=1) */}
                <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Step 1 · Compulsory Subscribe Link</span>
                    {hasOpenedConfirmLink && (
                      <span className="text-[var(--status-green)] flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Link opened</span>
                      </span>
                    )}
                  </div>

                  <a
                    href={YOUTUBE_SUB_CONFIRM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setHasOpenedConfirmLink(true)}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[var(--status-red)] hover:opacity-90 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-opacity"
                  >
                    <Youtube className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Open &amp; Subscribe to @TrendzOfShahid</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" strokeWidth={1.75} />
                  </a>
                  <p className="text-[11px] text-[var(--text-muted)] text-center font-mono break-all">
                    youtube.com/@TrendzOfShahid?sub_confirmation=1
                  </p>
                </div>

                {/* Step 2: Compulsory Confirmation Action */}
                <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {hasOpenedConfirmLink ? (
                      <ShieldCheck className="w-4 h-4 text-[var(--status-green)] shrink-0" strokeWidth={1.75} />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[var(--status-amber)] shrink-0" strokeWidth={1.75} />
                    )}
                    <span>
                      {hasOpenedConfirmLink
                        ? 'Step 2 · Confirm your channel subscription'
                        : 'Step 2 unlocks after clicking the Subscribe link above'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!hasOpenedConfirmLink}
                    onClick={handleConfirmSubscription}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors ${
                      hasOpenedConfirmLink
                        ? 'bg-[var(--status-green)] hover:opacity-90 text-[var(--text-inverse)] cursor-pointer'
                        : 'bg-[var(--bg-main)] text-[var(--text-muted)] border border-[var(--border-color)] cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>
                      {isSubscribed
                        ? 'Subscription Confirmed · Keep Watching'
                        : 'I Confirm I Subscribed to @TrendzOfShahid'}
                    </span>
                  </button>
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
          onClick={handleTriggerClick}
          className={`group w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] text-left cursor-pointer transition-colors flex items-center justify-between gap-2.5 ${className}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <IconFrame icon={Youtube} size="sm" tone="rose" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                YouTube · @TrendzOfShahid
              </p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">
                {isSubscribed
                  ? 'Subscribed · Study strategies & updates'
                  : 'Click to subscribe compulsorily & open channel'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono font-semibold shrink-0 whitespace-nowrap flex items-center gap-1">
            {isSubscribed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-green)]" strokeWidth={1.75} />
                <span className="text-[var(--status-green)]">Subscribed</span>
              </>
            ) : (
              <span className="text-[var(--status-red)]">Subscribe</span>
            )}
          </span>
        </button>
        {modalContent}
      </>
    );
  }

  if (variant === 'header') {
    return (
      <>
        <button
          type="button"
          onClick={handleTriggerClick}
          className={`inline-flex items-center justify-center gap-1 rounded-lg font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 leading-none border ${
            compact
              ? 'py-1 px-2 text-[10px]'
              : 'px-2.5 py-1.5 text-xs'
          } ${
            isSubscribed
              ? 'bg-[var(--bg-elevated)] border-[var(--status-green-border)] text-[var(--status-green)]'
              : 'bg-[var(--bg-elevated)] border-[var(--status-red-border)] text-[var(--status-red)]'
          } ${className}`}
          title={isSubscribed ? 'Subscribed to @TrendzOfShahid' : 'Subscribe to @TrendzOfShahid on YouTube'}
        >
          <Youtube className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0`} strokeWidth={1.75} />
          <span>{isSubscribed ? 'Subscribed' : 'Subscribe'}</span>
        </button>
        {modalContent}
      </>
    );
  }

  if (variant === 'guide') {
    return (
      <>
        <button
          type="button"
          onClick={handleTriggerClick}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
            isSubscribed
              ? 'bg-[var(--bg-elevated)] border-[var(--status-green-border)] text-[var(--status-green)]'
              : 'bg-[var(--status-red)] border-[var(--status-red)] text-white hover:opacity-90'
          } ${className}`}
          title="Subscribe on YouTube"
        >
          <Youtube className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{isSubscribed ? 'Subscribed' : 'Subscribe'}</span>
        </button>
        {modalContent}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleTriggerClick}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
          isSubscribed
            ? 'bg-[var(--bg-elevated)] border-[var(--status-green-border)] text-[var(--status-green)]'
            : 'bg-[var(--bg-elevated)] border-[var(--status-red-border)] text-[var(--status-red)]'
        } ${className}`}
        title="Visit @TrendzOfShahid on YouTube (Subscribe Confirmation)"
      >
        <Youtube className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
        <span>{isSubscribed ? 'Subscribed' : 'Subscribe'}</span>
      </button>
      {modalContent}
    </>
  );
};
