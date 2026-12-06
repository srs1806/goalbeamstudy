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
  'polygon(0% 0%, 50.4% 0%, 49.1% 14%, 50.8% 28%, 48.9% 42%, 50.9% 56%, 49.0% 70%, 50.6% 85%, 49.2% 100%, 0% 100%)';

const BOOK_RIGHT_CLIP =
  'polygon(50.4% 0%, 100% 0%, 100% 100%, 49.2% 100%, 50.6% 85%, 49.0% 70%, 50.9% 56%, 48.9% 42%, 50.8% 28%, 49.1% 14%)';

const MAGIC_SPARKS: ReadonlyArray<{ x: string; y: string; color: string; size: number; delay: string }> = [
  { x: '-62px', y: '-44px', color: '#fde047', size: 4.5, delay: '5680ms' },
  { x: '64px', y: '-46px', color: '#7dd3fc', size: 4.5, delay: '5740ms' },
  { x: '-72px', y: '8px', color: '#38bdf8', size: 4, delay: '5820ms' },
  { x: '70px', y: '14px', color: '#fef08a', size: 4, delay: '5880ms' },
  { x: '-46px', y: '56px', color: '#fbbf24', size: 4, delay: '5940ms' },
  { x: '48px', y: '54px', color: '#38bdf8', size: 4.5, delay: '6000ms' },
  { x: '0px', y: '-72px', color: '#fef9c3', size: 4, delay: '5840ms' },
  { x: '0px', y: '72px', color: '#7dd3fc', size: 3.5, delay: '6040ms' },
  { x: '-36px', y: '-62px', color: '#bae6fd', size: 3.5, delay: '6100ms' },
  { x: '40px', y: '-60px', color: '#fde047', size: 3.5, delay: '6160ms' },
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
  const [activeBeat, setActiveBeat] = useState<number>(1);
  const [isPainted, setIsPainted] = useState<boolean>(false);
  const [isLogoReady, setIsLogoReady] = useState<boolean>(false);
  const [useBookFallback, setUseBookFallback] = useState<boolean>(false);
  const [useLeafFallback, setUseLeafFallback] = useState<boolean>(false);
  const [useLogoFallback, setUseLogoFallback] = useState<boolean>(false);
  const [glideTransform, setGlideTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [loadingProgress, setLoadingProgress] = useState<number>(4);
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
    let lastBeat = 1;

    // Proper 10-Second (10,000ms) Element-by-Element Emblem Choreography:
    //   0    – 1400ms : 01. Real open book unfolds gently at center
    //   1400 – 2920ms : 02. Center spine tears; right half peels away cleanly, left wing tucks into left slot
    //   2920 – 4520ms : 03. Fresh botanical leaf enters cleanly on the right & pivots smoothly from stem to +39deg
    //   4520 – 5620ms : 04. Sculpted center 'S' bridges the book wing and tilted leaf with crisp silhouette contrast
    //   5620 – 7300ms : 05. Central 'S' radiates golden & cyan magic ripples + luminous circuit traces outward
    //   7300 – 8300ms : 06. Clean diagonal prism shine sweeps smoothly across the assembled emblem
    //   8300 – 9150ms : 07. Luminous morph into official GOALBEAM logo inside its crystal lock ring
    //   9150 – 10000ms: Glides seamlessly into resting Hero / Header emblem slot as dashboard reveals
    const STORY_TOTAL_MS = 8300;
    const TRANSFORM_HOLD_MS = 850;
    const MAX_NETWORK_WAIT_MS = 9100;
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

    const updateBeat = (nextBeat: number) => {
      if (nextBeat !== lastBeat) {
        lastBeat = nextBeat;
        setActiveBeat(nextBeat);
      }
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
        const p = Math.round(4 + (elapsedMs / STORY_TOTAL_MS) * 79);
        setLoadingProgress(p);

        if (elapsedMs < 1400) {
          updateBeat(1);
          setStatusText('Opening your study book');
        } else if (elapsedMs < 2920) {
          updateBeat(2);
          setStatusText('Shaping the left knowledge wing');
        } else if (elapsedMs < 4520) {
          updateBeat(3);
          setStatusText('Balancing growth with a tilted leaf');
        } else if (elapsedMs < 5620) {
          updateBeat(4);
          setStatusText('Anchoring the core S at center');
        } else if (elapsedMs < 7300) {
          updateBeat(5);
          setStatusText('Radiating circuit light from center');
        } else {
          updateBeat(6);
          setStatusText('Polishing with a soft prism shine');
        }
      } else if (!isLogoReadyRef.current && elapsedMs < MAX_NETWORK_WAIT_MS) {
        setStage('story');
        updateBeat(6);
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
          updateBeat(7);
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
          transition: 'opacity 680ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 54vmax at 50% 42%, var(--accent-glow) 0%, transparent 64%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 38vmax at 62% 54%, rgba(251, 191, 36, 0.08) 0%, transparent 62%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            opacity: 0.08,
            WebkitMaskImage:
              'radial-gradient(circle 44vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
            maskImage:
              'radial-gradient(circle 44vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Responsive Center Showcase Stage */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center justify-center text-center overflow-visible">
        <div
          ref={emblemRef}
          className="relative flex items-center justify-center rounded-full overflow-visible"
          style={{
            width: 'clamp(10.5rem, 37vmin, 15.25rem)',
            height: 'clamp(10.5rem, 37vmin, 15.25rem)',
            transform: glideTransform,
            transformOrigin: 'center center',
            transition: isGliding
              ? 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)'
              : undefined,
            willChange: 'transform',
          }}
        >
          {/* Architectural Outer Reticle + Orbital Ring Around Stage */}
          <div
            aria-hidden="true"
            className={`absolute -inset-6 pointer-events-none ${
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
                strokeOpacity="0.32"
                strokeWidth="1"
                strokeDasharray="6 10"
              />
              <circle
                cx="128"
                cy="128"
                r="114"
                stroke="#fbbf24"
                strokeOpacity="0.22"
                strokeWidth="0.9"
                strokeDasharray="2 14"
              />
            </svg>
          </div>

          {/* Step 7 Transform Rim Highlight */}
          {isTransforming && (
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-full pointer-events-none logo-fusion-ring"
              style={{
                border: '1.5px solid rgba(56, 189, 248, 0.78)',
                boxShadow: '0 0 24px rgba(56, 189, 248, 0.45)',
              }}
            />
          )}

          {/* Circular Obsidian Medallion Stage (clean dark velvet backdrop matching GOALBEAM emblem) */}
          <div
            className="keep-dark-surface relative w-full h-full rounded-full overflow-hidden"
            style={{
              backgroundColor: '#050811',
              border: isGliding
                ? '1px solid rgba(56, 189, 248, 0.25)'
                : isTransforming
                ? '2px solid rgba(103, 232, 249, 0.88)'
                : '1.5px solid rgba(56, 189, 248, 0.36)',
              boxShadow: isGliding
                ? '0 0 10px rgba(6, 182, 212, 0.14)'
                : isTransforming
                ? '0 0 44px rgba(56, 189, 248, 0.48), 0 0 24px rgba(251, 191, 36, 0.28)'
                : '0 18px 46px rgba(2, 6, 23, 0.56), 0 0 26px rgba(56, 189, 248, 0.14), inset 0 0 26px rgba(15, 23, 42, 0.75)',
              transition:
                'box-shadow 520ms ease-out, border-color 520ms ease-out',
            }}
          >
            {/* STEPS 1 – 6: Real Book -> Tear Right Half -> Tilted Leaf -> Center 'S' -> Magic Circuits -> Shine */}
            <div
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{
                opacity: showFinishedEmblem ? 0 : 1,
                transform: showFinishedEmblem ? 'scale(0.96)' : 'scale(1)',
                transition:
                  'opacity 720ms cubic-bezier(0.22, 1, 0.36, 1), transform 720ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* STEP 1 & 2 (0–2920ms): Real Open Book Enters Whole, Tears Right Half Cleanly Away, Left Wing Tucks Left */}
              <div
                className={`absolute inset-[9%] ${isPainted ? 'story-book-stage' : 'opacity-0'}`}
              >
                {/* Left Book Wing — Settles cleanly into left quadrant (no overlap with right leaf) */}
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
                        filter: 'contrast(1.16) brightness(1.03)',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 90% 74% at 50% 50%, #000 72%, transparent 98%)',
                        maskImage:
                          'radial-gradient(ellipse 90% 74% at 50% 50%, #000 72%, transparent 98%)',
                      }}
                    />
                  ) : (
                    <IllustratedOpenBookFallback />
                  )}
                </div>

                {/* Right Book Half — Flush at start, then tears cleanly off & dissolves */}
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
                        filter: 'contrast(1.16) brightness(1.03)',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 90% 74% at 50% 50%, #000 72%, transparent 98%)',
                        maskImage:
                          'radial-gradient(ellipse 90% 74% at 50% 50%, #000 72%, transparent 98%)',
                      }}
                    />
                  ) : (
                    <IllustratedOpenBookFallback />
                  )}
                </div>

                {/* Luminous Spine Tear Line & Delicate Paper Shreds (1380ms–2500ms) */}
                {isPainted && (
                  <>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 100"
                      className="absolute inset-0 w-full h-full pointer-events-none story-tear-seam"
                    >
                      <path
                        d="M 50.4 17 L 49.1 28 L 50.8 39 L 48.9 50 L 50.9 61 L 49.0 72 L 50.6 83"
                        stroke="#fef9c3"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                        style={{ filter: 'drop-shadow(0 0 6px rgba(254, 240, 138, 0.92))' }}
                      />
                    </svg>
                    {[
                      { top: '24%', x: '16px', y: '-8px', rot: '26deg', delay: '1500ms', w: 5, h: 7 },
                      { top: '40%', x: '23px', y: '2px', rot: '-34deg', delay: '1550ms', w: 6, h: 5 },
                      { top: '54%', x: '20px', y: '9px', rot: '42deg', delay: '1600ms', w: 4, h: 6 },
                      { top: '68%', x: '17px', y: '14px', rot: '-24deg', delay: '1650ms', w: 5, h: 4 },
                      { top: '79%', x: '12px', y: '18px', rot: '31deg', delay: '1700ms', w: 4, h: 5 },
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

              {/* STEP 3 (2920–4520ms): Fresh Botanical Leaf Enters Cleanly on Right Wing & Pivots Smoothly From Stem Base (+39deg) */}
              <div
                className={`absolute left-[38%] top-[20%] w-[38%] h-[58%] pointer-events-none ${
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
                      filter: 'contrast(1.14) saturate(1.18) brightness(1.06)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 68% 84% at 50% 50%, #000 62%, transparent 95%)',
                      maskImage:
                        'radial-gradient(ellipse 68% 84% at 50% 50%, #000 62%, transparent 95%)',
                    }}
                  />
                ) : (
                  <IllustratedLeafFallback uid={uid} />
                )}
              </div>

              {/* STEP 5 (5620–7300ms): Luminous Circuit Linework & Radiating Magic Flow Across Book + Leaf */}
              {isPainted && (
                <>
                  <svg
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <defs>
                      <linearGradient id={`${uid}-traceGold`} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="100%" stopColor="#f59e0b" />
                      </linearGradient>
                      <linearGradient id={`${uid}-traceCyan`} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#7dd3fc" />
                        <stop offset="100%" stopColor="#0284c7" />
                      </linearGradient>
                    </defs>
                    {/* Left book wing golden & cyan frame lines tracing outward from center */}
                    <path
                      pathLength={100}
                      d="M 122 202 C 98 182 76 170 50 164 L 50 56 C 78 60 100 72 116 88"
                      stroke={`url(#${uid}-traceGold)`}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="story-circuit-path"
                      style={{ '--trace-delay': '5780ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 118 206 C 92 188 68 178 40 174 L 40 72 L 66 96 L 66 138"
                      stroke={`url(#${uid}-traceCyan)`}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="story-circuit-path"
                      style={{ '--trace-delay': '5920ms' } as React.CSSProperties}
                    />
                    {/* Right leaf wing golden border & cyan central veins tracing outward from center stem */}
                    <path
                      pathLength={100}
                      d="M 130 206 C 142 196 156 188 168 180 C 198 154 214 108 214 50 C 160 58 128 84 114 108"
                      stroke={`url(#${uid}-traceCyan)`}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="story-circuit-path"
                      style={{ '--trace-delay': '5840ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 142 138 L 208 56 M 174 98 L 174 74 M 164 112 L 186 112"
                      stroke={`url(#${uid}-traceGold)`}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      className="story-circuit-path"
                      style={{ '--trace-delay': '6020ms' } as React.CSSProperties}
                    />
                  </svg>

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
                        border: '2px solid rgba(253, 224, 71, 0.85)',
                        boxShadow: '0 0 18px rgba(251, 191, 36, 0.45)',
                      }}
                    />
                    <div
                      className="absolute w-[62%] h-[62%] rounded-full story-magic-wave-2"
                      style={{
                        border: '1.5px solid rgba(56, 189, 248, 0.88)',
                        boxShadow: '0 0 22px rgba(56, 189, 248, 0.52)',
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
                </>
              )}

              {/* STEP 4 & 5 (4520–7300ms): Crisp Center 'S' Emerges Cleanly & Radiates Energy */}
              <div
                className={`absolute inset-0 flex items-center justify-center pointer-events-none ${
                  isPainted ? 'story-center-s' : 'opacity-0'
                }`}
              >
                <div className={isPainted ? 'story-s-magic-glyph' : undefined}>
                  <svg
                    viewBox="0 0 80 100"
                    className="w-[4.1rem] h-[5.1rem] sm:w-[4.7rem] sm:h-[5.8rem]"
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
                      fill="#050811"
                      fillOpacity="0.94"
                      stroke="#050811"
                      strokeOpacity="0.94"
                      strokeWidth="7.5"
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

              {/* STEP 6 (7300–8300ms): Clean Diagonal Prism Shine Sweeping Across Assembled Emblem */}
              {isPainted && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full overflow-hidden z-20"
                >
                  <div
                    className="w-1/2 h-[145%] -top-[22%] relative story-subtle-shine"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.56) 48%, rgba(186,230,253,0.42) 66%, transparent 100%)',
                    }}
                  />
                </div>
              )}
            </div>

            {/* STEP 7 (8300–10000ms): Morphs Into Official GOALBEAM Logo & Glides to Resting Slot */}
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
                    'opacity 760ms cubic-bezier(0.22, 1, 0.36, 1), transform 760ms cubic-bezier(0.22, 1, 0.36, 1)',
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
                  transition: 'opacity 720ms cubic-bezier(0.22, 1, 0.36, 1)',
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
                <circle cx="128" cy="128" r="126" fill="#050811" />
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

        {/* Clean Title, 7-Beat Architectural Step Ticks & Progress Bar */}
        <div
          className="mt-8 sm:mt-9 w-full max-w-[290px] sm:max-w-[350px] space-y-2.5"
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
          <div className="flex items-center justify-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight leading-none">
            <span className="brand-wordmark">GOALBEAM</span>
          </div>

          <p
            className="text-xs sm:text-[13px] font-semibold tracking-wide [text-wrap:balance]"
            style={{ color: 'var(--text-primary)', opacity: 0.9 }}
          >
            {subtitleCopy}
          </p>

          {/* 7 Hairline Formation Stage Ticks */}
          <div className="grid grid-cols-7 gap-1.5 pt-1" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7].map((beat) => {
              const isLit = beat <= activeBeat;
              return (
                <span
                  key={beat}
                  className="h-[2.5px] rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: isLit ? 'var(--accent-primary)' : 'var(--border-color)',
                    opacity: isLit ? 1 : 0.45,
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-0.5 text-[11px] sm:text-xs">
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
