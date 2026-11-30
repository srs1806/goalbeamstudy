import React, { useEffect, useState, useRef, useId } from 'react';
import logoImg256 from '../assets/logo-256.png';
import { getAppAssetUrl } from '../utils/seoMetadata';
import { playSoftStartupChime } from '../utils/audio';
import { preloadAllWorkspacePages } from '../utils/pagePreloader';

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

export const LaunchPortalTransition: React.FC<LaunchPortalTransitionProps> = ({
  mode,
  studentName = 'Scholar',
  targetPercentage = 95,
  onBeforeMeasure,
  onGlideStart,
  onComplete,
}) => {
  const uid = useId().replace(/:/g, '');
  const [step, setStep] = useState<number>(0);
  const [isGliding, setIsGliding] = useState<boolean>(false);
  const [glideTransform, setGlideTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [loadingProgress, setLoadingProgress] = useState<number>(8);
  const [statusText, setStatusText] = useState<string>('Preparing study workspace...');
  const [logoSrc, setLogoSrc] = useState<string>(logoImg256);

  const emblemRef = useRef<HTMLDivElement>(null);
  const onBeforeMeasureRef = useRef(onBeforeMeasure);
  const onGlideStartRef = useRef(onGlideStart);
  const onCompleteRef = useRef(onComplete);
  onBeforeMeasureRef.current = onBeforeMeasure;
  onGlideStartRef.current = onGlideStart;
  onCompleteRef.current = onComplete;

  // Pre-decode higher-res emblem asset cleanly while parts assemble
  useEffect(() => {
    let active = true;
    const hiResSrc = getAppAssetUrl('favicon-512x512.png');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (active) {
        setLogoSrc(hiResSrc);
      }
    };
    img.src = hiResSrc;
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    // Immediately skip entrance for visitors with reduced-motion enabled
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    if (prefersReduced) {
      void preloadAllWorkspacePages();
      onCompleteRef.current('hero');
      return;
    }

    let cancelled = false;
    let fusionDone = false;
    let preloadDone = false;
    let glideStarted = false;
    let realPercent = 8;

    const startedAt = Date.now();
    const totalEntranceMs = 4200;
    const timeoutIds: number[] = [];
    const rafIds: number[] = [];

    const safeChime = () => {
      try {
        playSoftStartupChime();
      } catch {
        // Ignore browser autoplay restrictions before first gesture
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
          rect.top >= 20 &&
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
      if (!fusionDone || !preloadDone) return;
      glideStarted = true;

      setLoadingProgress(100);
      setStatusText('Ready');
      try {
        onBeforeMeasureRef.current?.();
      } catch {}

      const measureRaf = window.requestAnimationFrame(() => {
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
        setIsGliding(true);

        const applyGlideRaf = window.requestAnimationFrame(() => {
          if (cancelled) return;
          setGlideTransform(
            `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
          );
        });
        rafIds.push(applyGlideRaf);

        const doneTimer = window.setTimeout(() => {
          if (cancelled) return;
          cancelled = true;
          onCompleteRef.current(targetKind);
        }, 900);
        timeoutIds.push(doneTimer);
      });
      rafIds.push(measureRaf);
    };

    // Unhurried, clearly visible choreography (~4.2s assembly + fusion + 0.9s glide)
    setStep(0);
    setIsGliding(false);
    setGlideTransform('translate3d(0px, 0px, 0) scale(1)');

    rafIds.push(
      window.requestAnimationFrame(() => {
        if (!cancelled) setStep(1);
      })
    );

    timeoutIds.push(
      window.setTimeout(() => !cancelled && setStep(2), 550),
      window.setTimeout(() => !cancelled && setStep(3), 1180),
      window.setTimeout(() => !cancelled && setStep(4), 1820),
      window.setTimeout(() => !cancelled && setStep(5), 2460),
      window.setTimeout(() => !cancelled && setStep(6), 3320),
      window.setTimeout(() => !cancelled && setStep(7), 3680),
      window.setTimeout(() => {
        if (cancelled) return;
        fusionDone = true;
        startGlideToTarget();
      }, 4250),
      window.setTimeout(() => {
        if (cancelled) return;
        preloadDone = true;
        fusionDone = true;
        startGlideToTarget();
      }, 5600)
    );

    const progressTicker = window.setInterval(() => {
      if (cancelled || glideStarted) return;
      const elapsed = Date.now() - startedAt;
      const timeCap = Math.min(95, Math.round((elapsed / totalEntranceMs) * 95));
      const allowedTarget =
        fusionDone && preloadDone
          ? 100
          : Math.min(Math.max(realPercent, timeCap), 96);

      setLoadingProgress((prev) => Math.max(prev, allowedTarget));

      if (elapsed < 1050) {
        setStatusText('Loading syllabus modules...');
      } else if (elapsed < 2200) {
        setStatusText('Assembling Class 10 workspace...');
      } else if (elapsed < 3300) {
        setStatusText('Syncing chapters & priority zones...');
      } else {
        setStatusText(`Calibrated for ${targetPercentage}% target`);
      }
    }, 70);

    void preloadAllWorkspacePages((update) => {
      if (cancelled) return;
      realPercent = Math.max(realPercent, update.percent);
      if (update.loaded >= update.total) {
        preloadDone = true;
        startGlideToTarget();
      }
    })
      .then(() => {
        if (cancelled) return;
        realPercent = 100;
        preloadDone = true;
        startGlideToTarget();
      })
      .catch(() => {
        if (cancelled) return;
        preloadDone = true;
        startGlideToTarget();
      });

    return () => {
      cancelled = true;
      timeoutIds.forEach((id) => window.clearTimeout(id));
      rafIds.forEach((id) => window.cancelAnimationFrame(id));
      window.clearInterval(progressTicker);
    };
  }, [targetPercentage]);

  const handleLogoError = () => {
    if (logoSrc !== logoImg256) {
      setLogoSrc(logoImg256);
    }
  };

  const partEase = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const isFused = step >= 7;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="GOALBEAM Welcome Entrance"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden pointer-events-none"
    >
      {/* Theme-Matching Atmospheric Backdrop (gently fades when formed emblem glides away) */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundColor: 'var(--bg-main)',
          opacity: isGliding ? 0 : 1,
          transition: 'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 62vmax at 50% 44%, var(--accent-glow) 0%, transparent 66%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 42vmax at 62% 56%, rgba(251, 191, 36, 0.09) 0%, transparent 65%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            opacity: 0.14,
            WebkitMaskImage:
              'radial-gradient(circle 46vmax at 50% 44%, rgba(0,0,0,0.85) 0%, transparent 72%)',
            maskImage:
              'radial-gradient(circle 46vmax at 50% 44%, rgba(0,0,0,0.85) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Center Stage: Unclipped Flying Logo Pieces + Persistent Formed Emblem */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center justify-center text-center overflow-visible">
        <div
          ref={emblemRef}
          className="relative flex items-center justify-center rounded-full overflow-visible"
          style={{
            width: 'clamp(10rem, 38vmin, 15rem)',
            height: 'clamp(10rem, 38vmin, 15rem)',
            transform: glideTransform,
            transformOrigin: 'center center',
            transition: isGliding
              ? 'transform 880ms cubic-bezier(0.22, 1, 0.36, 1)'
              : undefined,
            willChange: 'transform',
          }}
        >
          {/* Outer Counter-Rotating Orbital Framing Rings */}
          {step >= 1 && (
            <>
              <div
                aria-hidden="true"
                className="absolute -inset-6 sm:-inset-8 pointer-events-none"
                style={{
                  opacity: isGliding ? 0 : 1,
                  transition: 'opacity 280ms ease-out',
                }}
              >
                <svg
                  viewBox="0 0 256 256"
                  fill="none"
                  className="w-full h-full portal-orbit-cw"
                  style={{ willChange: 'transform' }}
                >
                  <circle
                    cx="128"
                    cy="128"
                    r="122"
                    stroke="#38bdf8"
                    strokeOpacity="0.34"
                    strokeWidth="1.4"
                    strokeDasharray="6 9"
                  />
                  <line x1="128" y1="2" x2="128" y2="12" stroke="#38bdf8" strokeOpacity="0.78" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="128" y1="244" x2="128" y2="254" stroke="#38bdf8" strokeOpacity="0.78" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="2" y1="128" x2="12" y2="128" stroke="#fbbf24" strokeOpacity="0.75" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="244" y1="128" x2="254" y2="128" stroke="#fbbf24" strokeOpacity="0.75" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="128" cy="6" r="2.6" fill="#7dd3fc" />
                  <circle cx="250" cy="128" r="2.6" fill="#fde68a" />
                </svg>
              </div>

              <div
                aria-hidden="true"
                className="absolute -inset-3 sm:-inset-3.5 pointer-events-none"
                style={{
                  opacity: isGliding ? 0 : 1,
                  transition: 'opacity 250ms ease-out',
                }}
              >
                <svg
                  viewBox="0 0 256 256"
                  fill="none"
                  className="w-full h-full portal-orbit-ccw"
                  style={{ willChange: 'transform' }}
                >
                  <circle
                    cx="128"
                    cy="128"
                    r="123"
                    stroke="#38bdf8"
                    strokeOpacity="0.54"
                    strokeWidth="1.8"
                    strokeDasharray="64 42 18 42"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="128"
                    cy="128"
                    r="119"
                    stroke="#fbbf24"
                    strokeOpacity="0.45"
                    strokeWidth="1.4"
                    strokeDasharray="24 90 16 80"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </>
          )}

          {/* Layer 1: Obsidian Medallion Base & Docking Bezel (appears cleanly first) */}
          {step >= 1 && (
            <div
              className={`keep-dark-surface relative w-full h-full rounded-full bg-slate-950 p-[2px] ${
                !isGliding ? 'logo-piece-base-in' : ''
              } ${isFused || isGliding ? 'overflow-hidden' : 'overflow-visible'}`}
              style={{
                border: isGliding
                  ? '1px solid rgba(56, 189, 248, 0.28)'
                  : step >= 6
                  ? '2px solid rgba(103, 232, 249, 0.94)'
                  : '2px solid rgba(56, 189, 248, 0.52)',
                boxShadow: isGliding
                  ? '0 0 12px rgba(6, 182, 212, 0.16)'
                  : step >= 6
                  ? '0 0 54px rgba(56, 189, 248, 0.6), 0 0 28px rgba(251, 191, 36, 0.36), inset 0 0 18px rgba(56, 189, 248, 0.28)'
                  : '0 0 26px rgba(6, 182, 212, 0.26), inset 0 0 16px rgba(56, 189, 248, 0.14)',
                transition: 'box-shadow 500ms ease-out, border-color 500ms ease-out',
              }}
            >
              {/* Subtle radial docking crosshair guides inside empty disc until fusion */}
              <svg
                aria-hidden="true"
                viewBox="0 0 256 256"
                fill="none"
                className="absolute inset-0 w-full h-full rounded-full pointer-events-none"
                style={{
                  opacity: isFused ? 0 : 1,
                  transition: 'opacity 360ms ease-out',
                }}
              >
                <defs>
                  <radialGradient id={`${uid}-coreBg`} cx="50%" cy="46%" r="54%">
                    <stop offset="0%" stopColor="#12213b" />
                    <stop offset="64%" stopColor="#070c17" />
                    <stop offset="100%" stopColor="#03050a" />
                  </radialGradient>
                </defs>
                <circle cx="128" cy="128" r="126" fill={`url(#${uid}-coreBg)`} />
                <circle cx="128" cy="128" r="116" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.2" />
                <circle cx="128" cy="128" r="98" stroke="#fbbf24" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="3 8" />
              </svg>

              {/* Kinetic Impact Micro-Pulses as Each Real Logo Piece Snaps Into Center */}
              {step === 2 && !isGliding && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full pointer-events-none logo-lock-ping"
                  style={{ border: '2px solid rgba(56, 189, 248, 0.7)' }}
                />
              )}
              {step === 3 && !isGliding && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full pointer-events-none logo-lock-ping"
                  style={{ border: '2px solid rgba(251, 191, 36, 0.75)' }}
                />
              )}
              {step === 4 && !isGliding && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full pointer-events-none logo-lock-ping"
                  style={{ border: '2px solid rgba(56, 189, 248, 0.8)' }}
                />
              )}
              {step === 5 && !isGliding && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full pointer-events-none logo-lock-ping"
                  style={{ border: '2.5px solid rgba(251, 191, 36, 0.88)' }}
                />
              )}

              {/* Assembling Real GOALBEAM Logo Slices (100% solid early in flight over wide screen arc) */}
              <div
                aria-hidden="true"
                className="relative w-full h-full overflow-visible"
                style={{
                  perspective: '960px',
                  transformStyle: 'preserve-3d',
                  opacity: isFused ? 0 : 1,
                  transition: 'opacity 360ms ease-out',
                }}
              >
                {/* PIECE 2: Left Cyan Open-Book Cover & Page Folds (Sweeps from Bottom-Left) */}
                {step >= 2 && (
                  <svg
                    viewBox="0 0 256 256"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 w-full h-full block overflow-visible logo-piece-left-cyan-in"
                    style={{
                      willChange: 'transform, opacity',
                      filter:
                        'drop-shadow(0 0 14px rgba(56, 189, 248, 0.75)) drop-shadow(-8px 6px 18px rgba(14, 165, 233, 0.45))',
                    }}
                  >
                    <defs>
                      <mask id={`${uid}-maskLeft`}>
                        <rect width="256" height="256" fill="black" />
                        <path
                          d="M 30 62 L 104 96 L 106 168 L 124 196 L 118 220 C 80 202, 54 192, 30 192 Z"
                          fill="white"
                        />
                      </mask>
                      <clipPath id={`${uid}-clipLeft`}>
                        <path d="M 30 62 L 104 96 L 106 168 L 124 196 L 118 220 C 80 202, 54 192, 30 192 Z" />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${uid}-clipLeft)`}>
                      <circle cx="128" cy="128" r="126" fill="#060b14" />
                      <image
                        href={logoSrc}
                        x="0"
                        y="0"
                        width="256"
                        height="256"
                        preserveAspectRatio="xMidYMid meet"
                        mask={`url(#${uid}-maskLeft)`}
                      />
                    </g>
                    <path
                      d="M 32 66 L 102 98 L 105 168 L 121 196 L 116 216 C 82 200, 56 190, 32 190 Z"
                      stroke="#38bdf8"
                      strokeOpacity="0.68"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}

                {/* PIECE 3: Top-Left Brushed Gold Spine & Upper Flap Crest (Sweeps from Top-Left) */}
                {step >= 3 && (
                  <svg
                    viewBox="0 0 256 256"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 w-full h-full block overflow-visible logo-piece-gold-crest-in"
                    style={{
                      willChange: 'transform, opacity',
                      filter:
                        'drop-shadow(0 0 14px rgba(251, 191, 36, 0.78)) drop-shadow(-6px -6px 18px rgba(245, 158, 11, 0.45))',
                    }}
                  >
                    <defs>
                      <mask id={`${uid}-maskGold`}>
                        <rect width="256" height="256" fill="black" />
                        <path
                          d="M 40 38 C 78 40, 116 56, 138 82 L 116 102 L 98 96 L 44 68 Z"
                          fill="white"
                        />
                        <path
                          d="M 44 68 L 98 96 L 106 168 L 130 218 L 112 206 L 44 166 Z"
                          fill="white"
                        />
                      </mask>
                      <clipPath id={`${uid}-clipGold`}>
                        <path d="M 40 38 C 78 40, 116 56, 138 82 L 116 102 L 106 168 L 130 218 L 112 206 L 42 166 Z" />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${uid}-clipGold)`}>
                      <circle cx="128" cy="128" r="126" fill="#060b14" />
                      <image
                        href={logoSrc}
                        x="0"
                        y="0"
                        width="256"
                        height="256"
                        preserveAspectRatio="xMidYMid meet"
                        mask={`url(#${uid}-maskGold)`}
                      />
                    </g>
                    <path
                      d="M 42 40 C 78 42, 114 58, 136 82 L 115 101 L 105 167 L 128 214 L 112 203 L 44 164 Z"
                      stroke="#fbbf24"
                      strokeOpacity="0.72"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}

                {/* PIECE 4: Right Digital-Leaf Wing & Electric Veins (Banks from Top-Right) */}
                {step >= 4 && (
                  <svg
                    viewBox="0 0 256 256"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 w-full h-full block overflow-visible logo-piece-right-leaf-in"
                    style={{
                      willChange: 'transform, opacity',
                      filter:
                        'drop-shadow(0 0 14px rgba(56, 189, 248, 0.72)) drop-shadow(8px -6px 18px rgba(251, 191, 36, 0.35))',
                    }}
                  >
                    <defs>
                      <mask id={`${uid}-maskRight`}>
                        <rect width="256" height="256" fill="black" />
                        <path
                          d="M 128 80 C 156 50, 190 38, 224 40 C 230 98, 224 156, 192 184 C 170 202, 146 208, 126 220 C 138 188, 148 166, 152 132 C 152 106, 144 90, 128 80 Z"
                          fill="white"
                        />
                      </mask>
                      <clipPath id={`${uid}-clipRight`}>
                        <path d="M 128 80 C 156 50, 190 38, 224 40 C 230 98, 224 156, 192 184 C 170 202, 146 208, 126 220 C 138 188, 148 166, 152 132 C 152 106, 144 90, 128 80 Z" />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${uid}-clipRight)`}>
                      <circle cx="128" cy="128" r="126" fill="#060b14" />
                      <image
                        href={logoSrc}
                        x="0"
                        y="0"
                        width="256"
                        height="256"
                        preserveAspectRatio="xMidYMid meet"
                        mask={`url(#${uid}-maskRight)`}
                      />
                    </g>
                    <path
                      d="M 129 81 C 156 52, 189 40, 222 42 C 228 98, 222 154, 191 182 C 169 200, 146 206, 128 217"
                      stroke="#67e8f9"
                      strokeOpacity="0.72"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {/* PIECE 5: Central Interlocking Gold-Cyan "S" Core Ribbon (Drops from Front Depth) */}
                {step >= 5 && (
                  <svg
                    viewBox="0 0 256 256"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 w-full h-full block overflow-visible logo-piece-center-s-in"
                    style={{
                      willChange: 'transform, opacity',
                      filter:
                        'drop-shadow(0 0 18px rgba(251, 191, 36, 0.85)) drop-shadow(0 0 22px rgba(56, 189, 248, 0.55))',
                    }}
                  >
                    <defs>
                      <mask id={`${uid}-maskCenterS`}>
                        <rect width="256" height="256" fill="black" />
                        <path
                          d="M 126 76 C 148 76, 156 96, 151 124 C 156 156, 144 182, 121 182 C 97 182, 91 156, 97 128 C 93 98, 105 76, 126 76 Z"
                          fill="white"
                        />
                      </mask>
                      <clipPath id={`${uid}-clipCenterS`}>
                        <path d="M 126 76 C 148 76, 156 96, 151 124 C 156 156, 144 182, 121 182 C 97 182, 91 156, 97 128 C 93 98, 105 76, 126 76 Z" />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${uid}-clipCenterS)`}>
                      <circle cx="128" cy="128" r="126" fill="#060b14" />
                      <image
                        href={logoSrc}
                        x="0"
                        y="0"
                        width="256"
                        height="256"
                        preserveAspectRatio="xMidYMid meet"
                        mask={`url(#${uid}-maskCenterS)`}
                      />
                    </g>
                    <ellipse
                      cx="124"
                      cy="129"
                      rx="28"
                      ry="52"
                      stroke="#fde047"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </div>

              {/* Unified Crisp Finished GOALBEAM Emblem (fuses seamlessly at Step 7 and NEVER hides) */}
              <img
                src={logoSrc}
                alt="GOALBEAM Official Emblem"
                loading="eager"
                decoding="sync"
                onError={handleLogoError}
                className="absolute inset-[2px] w-[calc(100%-4px)] h-[calc(100%-4px)] aspect-square object-contain rounded-full block pointer-events-none select-none"
                style={{
                  opacity: isFused ? 1 : 0,
                  transform: isFused ? 'scale(1)' : 'scale(0.985)',
                  transition: 'opacity 360ms ease-out, transform 360ms ease-out',
                }}
              />

              {/* Fusion Radial Plasma Bloom, Double Shockwaves, Glints & Diagonal Light Sheen */}
              {step >= 6 && !isGliding && (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute -inset-9 rounded-full pointer-events-none logo-fusion-bloom"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(56,189,248,0.52) 0%, rgba(251,191,36,0.34) 44%, transparent 72%)',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full pointer-events-none logo-fusion-ring"
                    style={{
                      border: '2px solid rgba(56, 189, 248, 0.9)',
                      boxShadow: '0 0 22px rgba(56, 189, 248, 0.6)',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full pointer-events-none logo-fusion-ring-delayed"
                    style={{
                      border: '1.5px solid rgba(251, 191, 36, 0.85)',
                      boxShadow: '0 0 18px rgba(251, 191, 36, 0.45)',
                    }}
                  />
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="absolute -top-2.5 right-[14%] w-5 h-5 pointer-events-none logo-glint-pop"
                  >
                    <path d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z" fill="#e0f2fe" />
                  </svg>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="absolute bottom-[6%] -left-2.5 w-4 h-4 pointer-events-none logo-glint-pop"
                    style={{ animationDelay: '100ms' }}
                  >
                    <path d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z" fill="#fde68a" />
                  </svg>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="absolute top-[16%] -left-2.5 w-3.5 h-3.5 pointer-events-none logo-glint-pop"
                    style={{ animationDelay: '180ms' }}
                  >
                    <path d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z" fill="#7dd3fc" />
                  </svg>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none rounded-full overflow-hidden"
                  >
                    <div
                      className="w-1/2 h-[140%] -top-[20%] relative logo-fusion-sheen"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 45%, rgba(125,211,252,0.55) 64%, transparent 100%)',
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Calm Brand Wordmark & Subtle Readiness Bar below Emblem */}
        <div
          className="mt-8 w-full max-w-[260px] sm:max-w-[300px] space-y-2.5"
          style={{
            opacity: isGliding ? 0 : step >= 1 ? 1 : 0,
            transform: isGliding
              ? 'translate3d(0, 8px, 0)'
              : step >= 1
              ? 'translate3d(0, 0, 0)'
              : 'translate3d(0, 10px, 0)',
            transition: isGliding
              ? 'opacity 300ms ease-out, transform 300ms ease-out'
              : `opacity 560ms ${partEase}, transform 620ms ${partEase}`,
          }}
        >
          <div className="flex items-center justify-center gap-1.5 text-xl sm:text-2xl font-extrabold tracking-tight">
            <span className="brand-wordmark">GOALBEAM</span>
            <span className="select-none" style={{ color: 'var(--accent-primary)' }}>
              ⚡
            </span>
          </div>

          <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
            {mode === 'onboarding-complete'
              ? `Ready for ${studentName}`
              : mode === 'tour-complete'
              ? `Guide complete · ${studentName}`
              : statusText}
          </p>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden mx-auto"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div
              className="relative h-full rounded-full overflow-hidden transition-all duration-150"
              style={{
                width: `${loadingProgress}%`,
                background: 'linear-gradient(90deg, var(--accent-primary), #38bdf8, #fbbf24)',
                boxShadow: '0 0 10px var(--accent-glow)',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/2 portal-bar-shimmer"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
