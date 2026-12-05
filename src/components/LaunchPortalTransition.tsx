import React, { useEffect, useState, useRef, useId } from 'react';
import logoImg256 from '../assets/logo-256.png';
import realOpenBookImg from '../assets/images/real_open_book_1796486433836.jpg';
import realLeafImg from '../assets/images/real_botanical_leaf_1796486434477.jpg';
import { playSoftStartupChime } from '../utils/audio';

export type LaunchTransitionMode = 'welcome-launch' | 'onboarding-complete' | 'tour-complete';
export type BrandLogoTargetKind = 'hero' | 'header';

interface LaunchPortalTransitionProps {
  mode: LaunchTransitionMode;
  studentName?: string;
  targetPercentage?: number;
  firstPaperDate?: string;
  streakDays?: number;
  selectedSubjectsCount?: number;
  onBeforeMeasure?: () => void;
  onGlideStart?: (targetKind: BrandLogoTargetKind) => void;
  onComplete: (targetKind: BrandLogoTargetKind) => void;
  autoDurationMs?: number;
}

type EntranceStage = 'story' | 'transforming' | 'gliding';

const BOOK_LEFT_CLIP =
  'polygon(0% 0%, 50.6% 0%, 49.2% 14%, 51.0% 28%, 49.0% 42%, 51.1% 56%, 49.1% 70%, 50.8% 85%, 49.4% 100%, 0% 100%)';

const BOOK_RIGHT_CLIP =
  'polygon(50.6% 0%, 100% 0%, 100% 100%, 49.4% 100%, 50.8% 85%, 49.1% 70%, 51.1% 56%, 49.0% 42%, 51.0% 28%, 49.2% 14%)';

const MAGIC_SPARKS: ReadonlyArray<{ x: string; y: string; color: string; size: number; delay: string }> = [
  { x: '-58px', y: '-42px', color: '#fde047', size: 4.5, delay: '4580ms' },
  { x: '60px', y: '-44px', color: '#7dd3fc', size: 4.5, delay: '4640ms' },
  { x: '-68px', y: '8px', color: '#38bdf8', size: 4, delay: '4700ms' },
  { x: '66px', y: '14px', color: '#fef08a', size: 4, delay: '4760ms' },
  { x: '-44px', y: '54px', color: '#fbbf24', size: 4, delay: '4820ms' },
  { x: '46px', y: '52px', color: '#38bdf8', size: 4.5, delay: '4880ms' },
  { x: '0px', y: '-68px', color: '#fef9c3', size: 4, delay: '4740ms' },
  { x: '0px', y: '68px', color: '#7dd3fc', size: 3.5, delay: '4900ms' },
];

const IllustratedOpenBookFallback: React.FC = () => (
  <svg viewBox="0 0 256 256" fill="none" className="w-full h-full" aria-hidden="true">
    <rect x="20" y="48" width="108" height="160" rx="8" fill="#1e293b" stroke="#fbbf24" strokeWidth="3" />
    <rect x="128" y="48" width="108" height="160" rx="8" fill="#1e293b" stroke="#fbbf24" strokeWidth="3" />
    <path d="M 28 56 H 124 V 200 H 28 Z" fill="#fef3c7" />
    <path d="M 132 56 H 228 V 200 H 132 Z" fill="#fef3c7" />
    <line x1="40" y1="80" x2="112" y2="80" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <line x1="40" y1="100" x2="112" y2="100" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <line x1="40" y1="120" x2="112" y2="120" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <line x1="144" y1="80" x2="216" y2="80" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <line x1="144" y1="100" x2="216" y2="100" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <line x1="144" y1="120" x2="216" y2="120" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="2" />
    <rect x="124" y="48" width="8" height="160" fill="#0f172a" />
  </svg>
);

const IllustratedLeafFallback: React.FC<{ uid: string }> = ({ uid }) => (
  <svg viewBox="0 0 256 256" fill="none" className="w-full h-full" aria-hidden="true">
    <defs>
      <linearGradient id={`${uid}-leafFb`} x1="20%" y1="10%" x2="80%" y2="90%">
        <stop offset="0%" stopColor="#4ade80" />
        <stop offset="55%" stopColor="#16a34a" />
        <stop offset="100%" stopColor="#15803d" />
      </linearGradient>
    </defs>
    <path
      d="M 128 24 C 176 62 194 128 164 190 C 148 212 136 224 128 232 C 120 224 108 212 92 190 C 62 128 80 62 128 24 Z"
      fill={`url(#${uid}-leafFb)`}
      stroke="#86efac"
      strokeWidth="3"
    />
    <path d="M 128 36 V 236" stroke="#dcfce7" strokeWidth="4" strokeLinecap="round" />
    <path d="M 128 92 L 96 68 M 128 92 L 160 68 M 128 134 L 90 106 M 128 134 L 166 106 M 128 176 L 98 148 M 128 176 L 158 148" stroke="#bbf7d0" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const LaunchPortalTransition: React.FC<LaunchPortalTransitionProps> = ({
  mode,
  studentName = 'Scholar',
  targetPercentage = 95,
  onBeforeMeasure,
  onGlideStart,
  onComplete,
}) => {
  const uid = useId().replace(/:/g, '');
  const [stage, setStage] = useState<EntranceStage>('story');
  const [isPainted, setIsPainted] = useState<boolean>(false);
  const [isLogoReady, setIsLogoReady] = useState<boolean>(false);
  const [useBookFallback, setUseBookFallback] = useState<boolean>(false);
  const [useLeafFallback, setUseLeafFallback] = useState<boolean>(false);
  const [useLogoFallback, setUseLogoFallback] = useState<boolean>(false);
  const [glideTransform, setGlideTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [loadingProgress, setLoadingProgress] = useState<number>(6);
  const [statusText, setStatusText] = useState<string>('Opening your study book');

  const emblemRef = useRef<HTMLDivElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const isLogoReadyRef = useRef<boolean>(false);
  const onBeforeMeasureRef = useRef(onBeforeMeasure);
  const onGlideStartRef = useRef(onGlideStart);
  const onCompleteRef = useRef(onComplete);
  onBeforeMeasureRef.current = onBeforeMeasure;
  onGlideStartRef.current = onGlideStart;
  onCompleteRef.current = onComplete;

  const markLogoReady = () => {
    isLogoReadyRef.current = true;
    setIsLogoReady(true);
  };

  // Preload & decode the open book, botanical leaf, and official emblem before starting animations
  useEffect(() => {
    let active = true;

    const preloadAsset = (src: string, onFail?: () => void): Promise<void> =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'sync';
        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).finally(() => resolve());
          } else {
            resolve();
          }
        };
        img.onerror = () => {
          onFail?.();
          resolve();
        };
        img.src = src;
      });

    const logoEl = logoImgRef.current;
    if (logoEl && logoEl.complete && logoEl.naturalWidth > 0) {
      if (typeof logoEl.decode === 'function') {
        logoEl.decode().catch(() => {}).finally(markLogoReady);
      } else {
        markLogoReady();
      }
    }

    const safetyTimeout = window.setTimeout(() => {
      if (active) setIsPainted(true);
    }, 900);

    Promise.all([
      preloadAsset(realOpenBookImg, () => {
        if (active) setUseBookFallback(true);
      }),
      preloadAsset(realLeafImg, () => {
        if (active) setUseLeafFallback(true);
      }),
    ]).finally(() => {
      window.clearTimeout(safetyTimeout);
      if (active) {
        window.requestAnimationFrame(() => {
          if (active) setIsPainted(true);
        });
      }
    });

    return () => {
      active = false;
      window.clearTimeout(safetyTimeout);
    };
  }, []);

  useEffect(() => {
    if (!isPainted) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    if (prefersReduced) {
      onCompleteRef.current('hero');
      return;
    }

    let cancelled = false;
    let glideStarted = false;
    let rafId = 0;
    let doneTimerId = 0;
    let lastTick = 0;
    let elapsedMs = 0;
    let transformStartedAtMs: number | null = null;

    // 7-Step Story Choreography (~8.2 Seconds):
    //   0    – 1150ms : Step 1 — Real open book appears cleanly
    //   1150 – 2550ms : Step 2 — Right half tears down spine & disappears, leaving left half
    //   2550 – 3800ms : Step 3 — Botanical leaf appears upright and smoothly tilts into place
    //   3800 – 4550ms : Step 4 — Simple crisp letter 'S' appears in the center
    //   4550 – 5850ms : Step 5 — 'S' slowly spreads magical light & embers outward from center
    //   5850 – 6550ms : Step 6 — Gentle metallic shine passes across the emblem
    //   6550 – 7350ms : Step 7 — Transforms cleanly into official GOALBEAM website logo
    //   7350 – 8200ms : Overlay fades out while logo glides seamlessly to its resting slot
    const STORY_TOTAL_MS = 6550;
    const TRANSFORM_HOLD_MS = 850;
    const MAX_NETWORK_WAIT_MS = 7400;
    const GLIDE_DURATION_MS = 850;

    const safeChime = () => {
      try {
        playSoftStartupChime();
      } catch {
        // Ignore browser autoplay guard prior to interaction
      }
    };

    const resolveTargetSlot = (): { el: HTMLElement | null; kind: BrandLogoTargetKind } => {
      if (typeof document === 'undefined') return { el: null, kind: 'header' };
      const heroEl = document.querySelector<HTMLElement>('[data-brand-logo-target="hero"]');
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        const fitsInViewport =
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= 16 &&
          rect.bottom <= window.innerHeight - 16;
        if (fitsInViewport) {
          return { el: heroEl, kind: 'hero' };
        }
      }
      const headerEl = document.querySelector<HTMLElement>('[data-brand-logo-target="header"]');
      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return { el: headerEl, kind: 'header' };
        }
      }
      return { el: null, kind: 'header' };
    };

    const startGlideToTarget = () => {
      if (cancelled || glideStarted) return;
      glideStarted = true;

      setLoadingProgress(100);
      setStatusText('Entering your study workspace');
      try {
        onBeforeMeasureRef.current?.();
      } catch {}

      window.requestAnimationFrame(() => {
        if (cancelled) return;
        const startEl = emblemRef.current;
        const { el: targetEl, kind: targetKind } = resolveTargetSlot();

        if (!startEl || !targetEl) {
          cancelled = true;
          safeChime();
          onCompleteRef.current(targetKind);
          return;
        }

        const startRect = startEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();

        if (startRect.width <= 0 || targetRect.width <= 0) {
          cancelled = true;
          safeChime();
          onCompleteRef.current(targetKind);
          return;
        }

        const startCx = startRect.left + startRect.width / 2;
        const startCy = startRect.top + startRect.height / 2;
        const targetCx = targetRect.left + targetRect.width / 2;
        const targetCy = targetRect.top + targetRect.height / 2;

        const dx = targetCx - startCx;
        const dy = targetCy - startCy;
        const scale = targetRect.width / startRect.width;

        safeChime();
        onGlideStartRef.current?.(targetKind);
        setStage('gliding');

        window.requestAnimationFrame(() => {
          if (cancelled) return;
          setGlideTransform(
            `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
          );
        });

        doneTimerId = window.setTimeout(() => {
          if (cancelled) return;
          cancelled = true;
          onCompleteRef.current(targetKind);
        }, GLIDE_DURATION_MS + 20);
      });
    };

    const tick = (now: number) => {
      if (cancelled || glideStarted) return;
      if (lastTick === 0) {
        lastTick = now;
      } else {
        const dt = Math.min(Math.max(0, now - lastTick), 56);
        elapsedMs += dt;
        lastTick = now;
      }

      if (elapsedMs < STORY_TOTAL_MS) {
        setStage('story');
        const p = Math.round(6 + (elapsedMs / STORY_TOTAL_MS) * 76);
        setLoadingProgress(p);

        if (elapsedMs < 1150) {
          setStatusText('Opening your study book');
        } else if (elapsedMs < 2550) {
          setStatusText('Shaping the left knowledge wing');
        } else if (elapsedMs < 3800) {
          setStatusText('Balancing growth with a tilted leaf');
        } else if (elapsedMs < 4550) {
          setStatusText('Placing the core S at center');
        } else if (elapsedMs < 5850) {
          setStatusText('Spreading magic from the center');
        } else {
          setStatusText('Adding a gentle finishing shine');
        }
      } else if (!isLogoReadyRef.current && elapsedMs < MAX_NETWORK_WAIT_MS) {
        setStage('story');
        setLoadingProgress(84);
        setStatusText('Preparing your GOALBEAM emblem');
      } else {
        if (!isLogoReadyRef.current) {
          setUseLogoFallback(true);
          markLogoReady();
        }
        if (transformStartedAtMs === null) {
          transformStartedAtMs = elapsedMs;
          setStage('transforming');
        }
        const transformElapsed = elapsedMs - transformStartedAtMs;
        const p = Math.round(84 + Math.min(1, transformElapsed / TRANSFORM_HOLD_MS) * 16);
        setLoadingProgress(p);
        setStatusText(`Calibrated for your ${targetPercentage}% board goal`);

        if (transformElapsed >= TRANSFORM_HOLD_MS) {
          startGlideToTarget();
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimerId);
    };
  }, [isPainted, targetPercentage]);

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {}).finally(markLogoReady);
    } else {
      markLogoReady();
    }
  };

  const handleImgError = () => {
    setUseLogoFallback(true);
    markLogoReady();
  };

  const isTransforming = stage === 'transforming';
  const isGliding = stage === 'gliding';
  const showFinishedEmblem = isTransforming || isGliding;

  const formattedStudentName = studentName.trim() || 'Scholar';
  const subtitleCopy =
    mode === 'onboarding-complete'
      ? `Personalized Workspace Ready for ${formattedStudentName}`
      : mode === 'tour-complete'
      ? `Guided Tour Complete · Keep Shining, ${formattedStudentName}`
      : 'CBSE Class 10 · Course & Board Exam Mastery';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="GOALBEAM Welcome Entrance"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden pointer-events-none"
    >
      {/* Theme-Matched Full-Screen Backdrop (fades gently while finished logo glides to slot) */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundColor: 'var(--bg-main)',
          opacity: isGliding ? 0 : 1,
          transition: 'opacity 640ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 58vmax at 50% 42%, var(--accent-glow) 0%, transparent 66%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 42vmax at 60% 56%, rgba(251, 191, 36, 0.09) 0%, transparent 64%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            opacity: 0.1,
            WebkitMaskImage:
              'radial-gradient(circle 46vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
            maskImage:
              'radial-gradient(circle 46vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Responsive Center Showcase Stage */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center justify-center text-center overflow-visible">
        <div
          ref={emblemRef}
          className="relative flex items-center justify-center rounded-full overflow-visible"
          style={{
            width: 'clamp(10rem, 36vmin, 15rem)',
            height: 'clamp(10rem, 36vmin, 15rem)',
            transform: glideTransform,
            transformOrigin: 'center center',
            transition: isGliding
              ? 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)'
              : undefined,
            willChange: 'transform',
          }}
        >
          {/* Subtle Orbital Framing Ring Around Stage */}
          <div
            aria-hidden="true"
            className={`absolute -inset-5 pointer-events-none ${
              isPainted ? 'logo-geo-grid-fade' : 'opacity-0'
            }`}
            style={{
              opacity: isGliding ? 0 : undefined,
              transition: 'opacity 320ms ease-out',
            }}
          >
            <svg viewBox="0 0 256 256" fill="none" className="w-full h-full portal-orbit-cw">
              <circle
                cx="128"
                cy="128"
                r="122"
                stroke="#38bdf8"
                strokeOpacity="0.3"
                strokeWidth="1.1"
                strokeDasharray="6 10"
              />
            </svg>
          </div>

          {/* Step 7 Transform Rim Highlight */}
          {isTransforming && (
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-full pointer-events-none logo-fusion-ring"
              style={{
                border: '1.5px solid rgba(56, 189, 248, 0.72)',
                boxShadow: '0 0 22px rgba(56, 189, 248, 0.42)',
              }}
            />
          )}

          {/* Circular Obsidian Medallion Stage (blends pure black photo edges seamlessly) */}
          <div
            className="keep-dark-surface relative w-full h-full rounded-full overflow-hidden"
            style={{
              backgroundColor: '#04070e',
              border: isGliding
                ? '1px solid rgba(56, 189, 248, 0.25)'
                : isTransforming
                ? '2px solid rgba(103, 232, 249, 0.85)'
                : '1.5px solid rgba(56, 189, 248, 0.35)',
              boxShadow: isGliding
                ? '0 0 10px rgba(6, 182, 212, 0.14)'
                : isTransforming
                ? '0 0 42px rgba(56, 189, 248, 0.45), 0 0 22px rgba(251, 191, 36, 0.28)'
                : '0 14px 40px rgba(2, 6, 23, 0.55), 0 0 24px rgba(56, 189, 248, 0.14)',
              transition:
                'box-shadow 520ms ease-out, border-color 520ms ease-out',
            }}
          >
            {/* STEPS 1 – 6: Real Book -> Tear Right Half -> Tilted Leaf -> Center 'S' -> Magic Spread -> Shine */}
            <div
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{
                opacity: showFinishedEmblem ? 0 : 1,
                transform: showFinishedEmblem ? 'scale(0.96)' : 'scale(1)',
                transition:
                  'opacity 680ms cubic-bezier(0.22, 1, 0.36, 1), transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* STEP 1 & 2 (0–2550ms): Real Open Book Appears Whole, Then Right Half Tears Away */}
              <div
                className={`absolute inset-[8%] ${isPainted ? 'story-book-stage' : 'opacity-0'}`}
              >
                {/* Left Book Half — Stays neatly on the left side beside 'S' */}
                <div
                  className={`absolute inset-0 ${isPainted ? 'story-book-left-half' : ''}`}
                  style={{
                    clipPath: BOOK_LEFT_CLIP,
                    WebkitClipPath: BOOK_LEFT_CLIP,
                  }}
                >
                  {!useBookFallback ? (
                    <img
                      src={realOpenBookImg}
                      alt="Left page of open study book"
                      referrerPolicy="no-referrer"
                      onError={() => setUseBookFallback(true)}
                      className="w-full h-full object-contain pointer-events-none select-none"
                      style={{
                        mixBlendMode: 'lighten',
                        filter: 'contrast(1.14) brightness(1.04)',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 92% 76% at 50% 50%, #000 72%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 92% 76% at 50% 50%, #000 72%, transparent 100%)',
                      }}
                    />
                  ) : (
                    <IllustratedOpenBookFallback />
                  )}
                </div>

                {/* Right Book Half — Flush at first, then tears off and disappears */}
                <div
                  className={`absolute inset-0 ${isPainted ? 'story-book-right-half' : ''}`}
                  style={{
                    clipPath: BOOK_RIGHT_CLIP,
                    WebkitClipPath: BOOK_RIGHT_CLIP,
                  }}
                >
                  {!useBookFallback ? (
                    <img
                      src={realOpenBookImg}
                      alt="Right page tearing away"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain pointer-events-none select-none"
                      style={{
                        mixBlendMode: 'lighten',
                        filter: 'contrast(1.14) brightness(1.04)',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 92% 76% at 50% 50%, #000 72%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 92% 76% at 50% 50%, #000 72%, transparent 100%)',
                      }}
                    />
                  ) : (
                    <IllustratedOpenBookFallback />
                  )}
                </div>

                {/* Crisp Center Tear Line + Tiny Paper Shreds at 1150ms–1340ms */}
                {isPainted && (
                  <>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 100"
                      className="absolute inset-0 w-full h-full pointer-events-none story-tear-seam"
                    >
                      <path
                        d="M 50.4 17 L 49.2 28 L 51.0 39 L 49.0 50 L 51.1 61 L 49.1 72 L 50.8 83"
                        stroke="#fef9c3"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                        style={{ filter: 'drop-shadow(0 0 5px rgba(254, 240, 138, 0.9))' }}
                      />
                    </svg>
                    {[
                      { top: '26%', x: '16px', y: '-6px', rot: '26deg', delay: '1320ms', w: 5, h: 7 },
                      { top: '44%', x: '22px', y: '4px', rot: '-34deg', delay: '1360ms', w: 6, h: 5 },
                      { top: '62%', x: '19px', y: '10px', rot: '42deg', delay: '1400ms', w: 4, h: 6 },
                      { top: '76%', x: '14px', y: '14px', rot: '-24deg', delay: '1440ms', w: 5, h: 4 },
                    ].map((shred, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        className="absolute left-1/2 rounded-[1px] bg-amber-50/90 story-paper-shred pointer-events-none"
                        style={
                          {
                            top: shred.top,
                            width: `${shred.w}px`,
                            height: `${shred.h}px`,
                            boxShadow: '0 0 6px rgba(254, 243, 199, 0.65)',
                            '--shred-x': shred.x,
                            '--shred-y': shred.y,
                            '--shred-rot': shred.rot,
                            '--shred-delay': shred.delay,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </>
                )}
              </div>

              {/* STEP 3 (2550–3800ms): Botanical Leaf Appears Upright on the Right & Smoothly Tilts */}
              <div
                className={`absolute left-[36%] top-[20%] w-[58%] h-[58%] pointer-events-none ${
                  isPainted ? 'story-leaf-wrap' : 'opacity-0'
                }`}
              >
                {!useLeafFallback ? (
                  <img
                    src={realLeafImg}
                    alt="Fresh botanical leaf"
                    referrerPolicy="no-referrer"
                    onError={() => setUseLeafFallback(true)}
                    className="w-full h-full object-contain pointer-events-none select-none"
                    style={{
                      mixBlendMode: 'lighten',
                      filter: 'contrast(1.12) saturate(1.15) brightness(1.06)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 68% 84% at 50% 50%, #000 62%, transparent 96%)',
                      maskImage:
                        'radial-gradient(ellipse 68% 84% at 50% 50%, #000 62%, transparent 96%)',
                    }}
                  />
                ) : (
                  <IllustratedLeafFallback uid={uid} />
                )}
              </div>

              {/* STEP 5 (4550–5850ms): Magical Expansion From Center Over the Book & Leaf */}
              {isPainted && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div
                    className="w-[78%] h-[78%] rounded-full story-magic-core"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(254,249,195,0.88) 0%, rgba(251,191,36,0.46) 30%, rgba(56,189,248,0.42) 58%, transparent 78%)',
                      mixBlendMode: 'screen',
                    }}
                  />
                  <div
                    className="absolute w-[62%] h-[62%] rounded-full story-magic-wave-1"
                    style={{
                      border: '2px solid rgba(253, 224, 71, 0.82)',
                      boxShadow: '0 0 18px rgba(251, 191, 36, 0.45)',
                    }}
                  />
                  <div
                    className="absolute w-[62%] h-[62%] rounded-full story-magic-wave-2"
                    style={{
                      border: '1.5px solid rgba(56, 189, 248, 0.85)',
                      boxShadow: '0 0 20px rgba(56, 189, 248, 0.5)',
                    }}
                  />
                  {MAGIC_SPARKS.map((sp, i) => (
                    <span
                      key={i}
                      className="absolute rounded-full story-magic-spark"
                      style={
                        {
                          width: `${sp.size}px`,
                          height: `${sp.size}px`,
                          backgroundColor: sp.color,
                          boxShadow: `0 0 10px ${sp.color}`,
                          '--spark-x': sp.x,
                          '--spark-y': sp.y,
                          '--spark-delay': sp.delay,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              )}

              {/* STEP 4 & 5 (3800–5850ms): Simple Letter 'S' Appears at Center & Spreads Magic */}
              <div
                className={`absolute inset-0 flex items-center justify-center pointer-events-none ${
                  isPainted ? 'story-center-s' : 'opacity-0'
                }`}
              >
                <div className={isPainted ? 'story-s-magic-glyph' : undefined}>
                  <svg
                    viewBox="0 0 80 100"
                    className="w-[4.1rem] h-[5.1rem] sm:w-[4.6rem] sm:h-[5.7rem]"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={`${uid}-simpleSGrad`} x1="15%" y1="5%" x2="85%" y2="95%">
                        <stop offset="0%" stopColor="#fef9c3" />
                        <stop offset="42%" stopColor="#fde047" />
                        <stop offset="78%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#7dd3fc" />
                      </linearGradient>
                    </defs>
                    <text
                      x="40"
                      y="76"
                      textAnchor="middle"
                      fill="#04070e"
                      fillOpacity="0.88"
                      stroke="#04070e"
                      strokeOpacity="0.85"
                      strokeWidth="6"
                      strokeLinejoin="round"
                      style={{
                        fontFamily: 'Georgia, "Fraunces", serif',
                        fontWeight: 700,
                        fontSize: '78px',
                      }}
                    >
                      S
                    </text>
                    <text
                      x="40"
                      y="76"
                      textAnchor="middle"
                      fill={`url(#${uid}-simpleSGrad)`}
                      style={{
                        fontFamily: 'Georgia, "Fraunces", serif',
                        fontWeight: 700,
                        fontSize: '78px',
                      }}
                    >
                      S
                    </text>
                  </svg>
                </div>
              </div>

              {/* STEP 6 (5850–6550ms): Subtle Clean Shine Across the Assembled Logo */}
              {isPainted && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full overflow-hidden z-20"
                >
                  <div
                    className="w-1/2 h-[145%] -top-[22%] relative story-subtle-shine"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.52) 48%, rgba(186,230,253,0.38) 65%, transparent 100%)',
                    }}
                  />
                </div>
              )}
            </div>

            {/* STEP 7 (6550–8200ms): Transforms Into Official GOALBEAM Logo & Glides to Resting Slot */}
            {!useLogoFallback ? (
              <img
                ref={logoImgRef}
                src={logoImg256}
                alt="GOALBEAM Official Emblem"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                onLoad={handleImgLoad}
                onError={handleImgError}
                className="relative z-10 w-full h-full object-contain rounded-full block pointer-events-none select-none"
                style={{
                  opacity: showFinishedEmblem && isLogoReady ? 1 : 0,
                  transform: showFinishedEmblem && isLogoReady ? 'scale(1)' : 'scale(0.92)',
                  transition:
                    'opacity 740ms cubic-bezier(0.22, 1, 0.36, 1), transform 740ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            ) : (
              <svg
                viewBox="0 0 256 256"
                fill="none"
                aria-label="GOALBEAM Official Emblem"
                className="relative z-10 w-full h-full rounded-full block pointer-events-none select-none"
                style={{
                  opacity: showFinishedEmblem ? 1 : 0,
                  transition: 'opacity 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <defs>
                  <linearGradient id={`${uid}-fbCyan`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                  <linearGradient id={`${uid}-fbGold`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>
                <circle cx="128" cy="128" r="126" fill="#060b14" />
                <g strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 44 70 L 44 174 C 72 178 97 188 122 206" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                  <path d="M 55 80 L 55 48 C 82 51 104 63 119 80 M 56 84 L 56 162 C 80 169 104 181 124 202" stroke={`url(#${uid}-fbGold)`} strokeWidth="6.4" />
                  <path d="M 108 108 C 122 84 158 56 216 48 C 216 112 198 162 162 188 C 146 198 134 205 126 211" stroke={`url(#${uid}-fbCyan)`} strokeWidth="6.2" />
                  <path d="M 144 134 L 210 53 M 177 94 L 177 73 M 166 106 L 183 106" stroke="#38bdf8" strokeWidth="3.8" />
                  <path d="M 146 104 C 132 90 105 94 104 114 C 103 132 149 138 149 156 C 149 172 122 176 108 162" stroke={`url(#${uid}-fbGold)`} strokeWidth="6.4" />
                  <path d="M 140 106 C 126 98 115 104 115 116 C 115 123 122 127 128 131" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                  <path d="M 131 138 C 138 143 141 151 138 159 C 133 168 118 168 111 159" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                </g>
              </svg>
            )}
          </div>
        </div>

        {/* Clean Title, Subtitle & Subtle Progress Bar Underneath */}
        <div
          className="mt-8 sm:mt-9 w-full max-w-[280px] sm:max-w-[340px] space-y-2.5"
          style={{
            opacity: isGliding ? 0 : isPainted ? 1 : 0,
            transform: isGliding
              ? 'translate3d(0, 10px, 0)'
              : isPainted
              ? 'translate3d(0, 0, 0)'
              : 'translate3d(0, 14px, 0)',
            transition: isGliding
              ? 'opacity 340ms ease-out, transform 340ms ease-out'
              : 'opacity 680ms cubic-bezier(0.16, 1, 0.3, 1) 140ms, transform 720ms cubic-bezier(0.16, 1, 0.3, 1) 140ms',
          }}
        >
          <div className="flex items-center justify-center gap-1.5 text-2xl sm:text-[1.7rem] font-extrabold tracking-tight leading-none">
            <span className="brand-wordmark">GOALBEAM</span>
            <span className="select-none" style={{ color: 'var(--accent-primary)' }}>
              ⚡
            </span>
          </div>

          <p
            className="text-xs sm:text-[13px] font-semibold tracking-wide [text-wrap:balance]"
            style={{ color: 'var(--text-primary)', opacity: 0.92 }}
          >
            {subtitleCopy}
          </p>

          <div className="flex items-center justify-between gap-3 pt-1 text-[11px] sm:text-xs">
            <span className="font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
              {statusText}
            </span>
            <span
              className="font-mono font-bold tabular-nums shrink-0"
              style={{ color: 'var(--accent-primary)' }}
            >
              {loadingProgress}%
            </span>
          </div>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden mx-auto"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div
              className="relative h-full rounded-full overflow-hidden transition-all duration-200"
              style={{
                width: `${loadingProgress}%`,
                background: 'linear-gradient(90deg, var(--accent-primary), #38bdf8, #fbbf24)',
                boxShadow: '0 0 12px var(--accent-glow)',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/2 portal-bar-shimmer"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
