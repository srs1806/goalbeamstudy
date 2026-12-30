import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, Layers, X } from 'lucide-react';
import {
  formatFeatureUpdateDate,
  type FeatureUpdateEntry,
  type FeatureUpdateToastPayload,
} from '../data/featureUpdates';
import { renderFeatureUpdateIcon } from './UpdateHistoryDrawer';

interface WhatsNewToasterProps {
  payload: FeatureUpdateToastPayload | null;
  isPageReady: boolean;
  isSuppressed?: boolean;
  onDismissIds: (ids: string[]) => void;
  onRemindLaterIds: (ids: string[]) => void;
  onTryEntry: (entry: FeatureUpdateEntry) => void;
  onOpenHistory: (ids: string[]) => void;
}

const REVEAL_DELAY_MS = 900;

/**
 * Bottom-right docked "What's New" release dispatch driven from FEATURE_UPDATES.
 * - Always anchored cleanly in the bottom-right corner above BottomNav.
 * - Slides smoothly in from the right edge using a deliberately inverted
 *   warm-cream / midnight-amber palette so it stands out from both themes.
 * - Shows major updates as standalone cards and groups multiple minor updates
 *   together into a single compact card.
 */
export const WhatsNewToaster: React.FC<WhatsNewToasterProps> = ({
  payload,
  isPageReady,
  isSuppressed = false,
  onDismissIds,
  onRemindLaterIds,
  onTryEntry,
  onOpenHistory,
}) => {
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
  }, [payload?.id]);

  const shouldShow = Boolean(payload && isPageReady && delayPassed && !isSuppressed && !domModalOpen);
  if (!shouldShow || !payload) return null;

  const runAction = (cb: () => void) => {
    if (isClosing) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      cb();
      return;
    }
    setIsClosing(true);
    window.setTimeout(cb, 210);
  };

  const isGroup = payload.kind === 'group';
  const kickerLabel = isGroup
    ? "What's New"
    : payload.entry.importance === 'minor'
    ? 'Small Update'
    : 'Major Update';
  const dateIso = isGroup ? payload.addedAt : payload.entry.addedAt;
  const headingText = isGroup ? payload.title : payload.entry.title;

  return (
    <aside
      key={payload.id}
      role="status"
      aria-live="polite"
      aria-labelledby="whats-new-toaster-title"
      className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] sm:bottom-[82px] right-0 z-[126] w-[min(380px,calc(100vw-16px))] pointer-events-none"
    >
      <div
        className={`pointer-events-auto relative w-full rounded-l-2xl rounded-r-none overflow-hidden whats-new-dispatch-card ${
          isClosing
            ? 'toaster-right-exit motion-reduce:animate-none'
            : 'toaster-right-enter motion-reduce:animate-none'
        }`}
      >
        {/* Top accent band with a single smooth sheen sweep */}
        <div
          aria-hidden="true"
          className="relative h-1.5 w-full overflow-hidden whats-new-dispatch-band"
        >
          <span
            aria-hidden="true"
            className="block h-full w-1/3 bg-white/60 toaster-top-sheen"
          />
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 whats-new-dispatch-icon">
                {isGroup ? (
                  <Layers className="w-4 h-4" strokeWidth={2} />
                ) : (
                  renderFeatureUpdateIcon(payload.entry.icon, 'w-4 h-4')
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] leading-none">
                  <span className="font-bold tracking-tight whats-new-dispatch-kicker">
                    {kickerLabel}
                  </span>
                  <span aria-hidden="true" className="whats-new-dispatch-date">
                    ·
                  </span>
                  <span className="font-mono tabular-nums whats-new-dispatch-date">
                    {formatFeatureUpdateDate(dateIso)}
                  </span>
                </div>

                <h2
                  id="whats-new-toaster-title"
                  className="text-[15px] font-bold leading-snug tracking-tight whats-new-dispatch-title"
                >
                  {headingText}
                </h2>

                {!isGroup && (
                  <p className="text-[12.5px] leading-relaxed whats-new-dispatch-desc">
                    {payload.entry.description}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={isClosing}
              onClick={() => runAction(() => onDismissIds(payload.ids))}
              title="Dismiss update"
              aria-label="Dismiss update"
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors duration-150 whats-new-dispatch-close"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          {isGroup && (
            <ul className="max-h-[168px] overflow-y-auto space-y-1.5 pr-0.5">
              {payload.entries.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    disabled={isClosing}
                    onClick={() => runAction(() => onTryEntry(entry))}
                    className="w-full text-left px-2.5 py-2 rounded-lg flex items-start gap-2.5 cursor-pointer transition-colors duration-150 whats-new-dispatch-snooze"
                  >
                    <span className="mt-0.5 shrink-0 whats-new-dispatch-kicker">
                      {renderFeatureUpdateIcon(entry.icon, 'w-3.5 h-3.5')}
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block text-xs font-bold leading-snug whats-new-dispatch-title truncate">
                        {entry.title}
                      </span>
                      <span className="block text-[11px] leading-snug whats-new-dispatch-desc line-clamp-2">
                        {entry.description}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-3 whats-new-dispatch-footer">
            <button
              type="button"
              disabled={isClosing}
              onClick={() => runAction(() => onRemindLaterIds(payload.ids))}
              className="min-h-[38px] px-3 py-1.5 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0 whats-new-dispatch-snooze"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              <span>Remind Later</span>
            </button>

            <button
              type="button"
              disabled={isClosing}
              onClick={() =>
                runAction(() => {
                  if (isGroup) {
                    onOpenHistory(payload.ids);
                  } else {
                    onTryEntry(payload.entry);
                  }
                })
              }
              className="min-h-[38px] px-4 py-1.5 rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0 whats-new-dispatch-cta"
            >
              <span>{isGroup ? 'View All' : payload.entry.tryLabel || 'Try It'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
