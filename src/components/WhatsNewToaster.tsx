import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, X } from 'lucide-react';
import type { FeatureUpdateEntry } from '../data/featureUpdates';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { renderFeatureUpdateIcon } from './UpdateHistoryDrawer';

interface WhatsNewToasterProps {
  update: FeatureUpdateEntry | null;
  isPageReady: boolean;
  isSuppressed?: boolean;
  onDismiss: (entry: FeatureUpdateEntry) => void;
  onRemindLater: (entry: FeatureUpdateEntry) => void;
  onTryIt: (entry: FeatureUpdateEntry) => void;
}

const REVEAL_DELAY_MS = 900;

/**
 * Bottom-sliding "What's New" feature toast driven directly from FEATURE_UPDATES.
 * - Waits ~900ms after the page reveal finishes before sliding in.
 * - Automatically hides while any modal, drawer, or full-screen overlay is open.
 * - Shifts upward cleanly whenever the OfflineIndicator bar is visible.
 */
export const WhatsNewToaster: React.FC<WhatsNewToasterProps> = ({
  update,
  isPageReady,
  isSuppressed = false,
  onDismiss,
  onRemindLater,
  onTryIt,
}) => {
  const isOnline = useOnlineStatus();
  const [delayPassed, setDelayPassed] = useState(false);
  const [domModalOpen, setDomModalOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Wait ~900ms after page reveal completes
  useEffect(() => {
    if (!isPageReady) {
      setDelayPassed(false);
      return;
    }
    const timer = window.setTimeout(() => setDelayPassed(true), REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isPageReady]);

  // Suppress automatically whenever any child-component modal or drawer is open in the DOM
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkModalPresence = () => {
      const hasModal = Boolean(
        document.querySelector('[role="dialog"][aria-modal="true"], [data-overlay-open="true"]')
      );
      setDomModalOpen(hasModal);
    };
    checkModalPresence();

    const observer = new MutationObserver(checkModalPresence);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-modal', 'data-overlay-open'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setIsClosing(false);
  }, [update?.id]);

  const shouldShow = Boolean(update && isPageReady && delayPassed && !isSuppressed && !domModalOpen);
  if (!shouldShow || !update) return null;

  const runAction = (cb: () => void) => {
    if (isClosing) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      cb();
      return;
    }
    setIsClosing(true);
    window.setTimeout(cb, 190);
  };

  // Shift cleanly above the persistent bottom navigation bar (and higher when OfflineIndicator is active)
  const bottomPositionClass = isOnline
    ? 'bottom-[calc(82px+env(safe-area-inset-bottom))] sm:bottom-[86px]'
    : 'bottom-[calc(132px+env(safe-area-inset-bottom))] sm:bottom-[138px]';

  return (
    <aside
      key={update.id}
      role="status"
      aria-live="polite"
      aria-labelledby="whats-new-toaster-title"
      className={`fixed ${bottomPositionClass} right-3 left-3 sm:left-auto sm:right-5 z-[126] sm:w-[392px] pointer-events-none transition-[bottom] duration-250 ease-out motion-reduce:transition-none`}
    >
      <div
        className={`pointer-events-auto relative w-full rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-xl border border-[var(--border-color)] shadow-[0_18px_45px_-12px_rgba(0,0,0,0.55)] overflow-hidden text-[var(--text-primary)] ${
          isClosing
            ? 'toaster-grade-exit motion-reduce:animate-none'
            : 'toaster-grade-enter motion-reduce:animate-none'
        }`}
      >
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-[var(--accent-primary)]/85"
        />

        <div className="p-3.5 sm:p-4 space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
                {renderFeatureUpdateIcon(update.icon, 'w-4 h-4')}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-semibold text-[var(--accent-primary)]">
                  What&apos;s New
                </div>
                <h2
                  id="whats-new-toaster-title"
                  className="text-sm font-extrabold text-[var(--text-primary)] leading-snug"
                >
                  {update.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {update.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isClosing}
              onClick={() => runAction(() => onDismiss(update))}
              title="Dismiss update"
              aria-label="Dismiss update"
              className="min-w-[34px] min-h-[34px] rounded-lg bg-[var(--bg-elevated)] hover:border-rose-400 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              disabled={isClosing}
              onClick={() => runAction(() => onRemindLater(update))}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>Remind Me Later</span>
            </button>

            <button
              type="button"
              disabled={isClosing}
              onClick={() => runAction(() => onTryIt(update))}
              className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
            >
              <span>{update.tryLabel || 'Try It'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
