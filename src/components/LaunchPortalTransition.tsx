import React, { useEffect, useState, useRef, useId } from 'react';
import logoImg256 from '../assets/logo-256.png';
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

const CIRCUIT_NODES: ReadonlyArray<{
  cx: number;
  cy: number;
  r: number;
  color: string;
  delay: string;
}> = [
  { cx: 74, cy: 62, r: 4.3, color: '#fde047', delay: '6020ms' },
  { cx: 72, cy: 99, r: 4.1, color: '#38bdf8', delay: '6180ms' },
  { cx: 168, cy: 73, r: 4.5, color: '#fde047', delay: '6340ms' },
  { cx: 196, cy: 92, r: 4.0, color: '#38bdf8', delay: '6500ms' },
  { cx: 176, cy: 148, r: 4.2, color: '#fbbf24', delay: '6660ms' },
];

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
  const [useLogoFallback, setUseLogoFallback] = useState<boolean>(false);
  const [glideTransform, setGlideTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [loadingProgress, setLoadingProgress] = useState<number>(4);
  const [statusText, setStatusText] = useState<string>('Focusing your intent');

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

  useEffect(() => {
    let active = true;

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
    }, 350);

    window.requestAnimationFrame(() => {
      if (active) {
        window.clearTimeout(safetyTimeout);
        setIsPainted(true);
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

    // 10-Second Architectural Optical Beam Choreography:
    //   0    – 1300ms : 01. Optical aperture reticle & focal spark ignite at center
    //   1300 – 2850ms : 02. Three scattered energy beams converge cleanly into central Goal Beam axis
    //   2850 – 4500ms : 03. Left knowledge frame & right aerodynamic crest draw smoothly stroke-by-stroke
    //   4500 – 6000ms : 04. Interlocking dual-tone Gold & Cyan core S-prism weaves the halves together
    //   6000 – 7450ms : 05. Circuit milestone traces extend & lock onto 5 glowing nodes + resonance ring
    //   7450 – 8350ms : 06. Specular optical prism sheen sweeps diagonally across the forged emblem
    //   8350 – 9150ms : 07. Zero-jump crystallization into official GOALBEAM medallion
    //   9150 – 10000ms: Seamless glide directly into Hero / Header brand slot
    const STORY_TOTAL_MS = 8350;
    const TRANSFORM_HOLD_MS = 800;
    const MAX_NETWORK_WAIT_MS = 9100;
    const GLIDE_DURATION_MS = 850;

    const safeChime = () => {
      try {
        playSoftStartupChime();
      } catch {
        // Ignore browser autoplay guard prior to user gesture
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
        const p = Math.round(4 + (elapsedMs / STORY_TOTAL_MS) * 80);
        setLoadingProgress(p);

        if (elapsedMs < 1300) {
          updateBeat(1);
          setStatusText('Focusing your intent');
        } else if (elapsedMs < 2850) {
          updateBeat(2);
          setStatusText('Converging effort into one beam');
        } else if (elapsedMs < 4500) {
          updateBeat(3);
          setStatusText('Structuring your syllabus arcs');
        } else if (elapsedMs < 6000) {
          updateBeat(4);
          setStatusText('Forging the central focus prism');
        } else if (elapsedMs < 7450) {
          updateBeat(5);
          setStatusText('Connecting milestone circuit nodes');
        } else {
          updateBeat(6);
          setStatusText('Polishing optical emblem');
        }
      } else if (!isLogoReadyRef.current && elapsedMs < MAX_NETWORK_WAIT_MS) {
        setStage('story');
        updateBeat(6);
        setLoadingProgress(85);
        setStatusText('Crystallizing GOALBEAM emblem');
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
        const p = Math.round(85 + Math.min(1, transformElapsed / TRANSFORM_HOLD_MS) * 15);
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
      : 'Scattered Effort to Focused Mastery';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="GOALBEAM Welcome Entrance"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden pointer-events-none"
    >
      {/* Theme-Matched Backdrop */}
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
              'radial-gradient(circle 36vmax at 62% 54%, rgba(251, 191, 36, 0.08) 0%, transparent 62%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            opacity: 0.07,
            WebkitMaskImage:
              'radial-gradient(circle 44vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
            maskImage:
              'radial-gradient(circle 44vmax at 50% 42%, rgba(0,0,0,0.85) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Center Showcase Medallion */}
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
          {/* Outer Dual-Axis Optical Compass Ring */}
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
                strokeOpacity="0.34"
                strokeWidth="1"
                strokeDasharray="6 10"
              />
              <circle
                cx="128"
                cy="128"
                r="114"
                stroke="#fbbf24"
                strokeOpacity="0.24"
                strokeWidth="0.9"
                strokeDasharray="2 14"
              />
            </svg>
          </div>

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

          {/* Deep Obsidian Optical Lens Stage */}
          <div
            className="keep-dark-surface relative w-full h-full rounded-full overflow-hidden"
            style={{
              backgroundColor: '#050811',
              border: isGliding
                ? '1px solid rgba(56, 189, 248, 0.25)'
                : isTransforming
                ? '2px solid rgba(103, 232, 249, 0.88)'
                : '1.5px solid rgba(56, 189, 248, 0.38)',
              boxShadow: isGliding
                ? '0 0 10px rgba(6, 182, 212, 0.14)'
                : isTransforming
                ? '0 0 44px rgba(56, 189, 248, 0.48), 0 0 24px rgba(251, 191, 36, 0.28)'
                : '0 18px 48px rgba(2, 6, 23, 0.62), 0 0 28px rgba(56, 189, 248, 0.16), inset 0 0 28px rgba(15, 23, 42, 0.82)',
              transition: 'box-shadow 520ms ease-out, border-color 520ms ease-out',
            }}
          >
            {/* STEPS 1–6: Pure Architectural Optical Construction Matching GOALBEAM Geometry */}
            <div
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{
                opacity: showFinishedEmblem ? 0 : 1,
                transform: showFinishedEmblem ? 'scale(1)' : 'scale(1)',
                transition: 'opacity 720ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {isPainted && (
                <svg
                  viewBox="0 0 256 256"
                  fill="none"
                  aria-hidden="true"
                  className="w-full h-full"
                >
                  <defs>
                    <radialGradient id={`${uid}-coreGlow`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
                      <stop offset="32%" stopColor="#fbbf24" stopOpacity="0.45" />
                      <stop offset="68%" stopColor="#38bdf8" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#050811" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id={`${uid}-goldStroke`} x1="12%" y1="8%" x2="88%" y2="92%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="48%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                    <linearGradient id={`${uid}-cyanStroke`} x1="15%" y1="10%" x2="90%" y2="90%">
                      <stop offset="0%" stopColor="#bae6fd" />
                      <stop offset="45%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>

                  {/* Beat 1 (0-1300ms): Subtle Golden-Ratio Compass Lines & Core Singularity */}
                  <g className="beam-aperture-grid">
                    <circle
                      cx="128"
                      cy="128"
                      r="86"
                      stroke="#38bdf8"
                      strokeOpacity="0.16"
                      strokeWidth="0.9"
                      strokeDasharray="3 7"
                    />
                    <circle
                      cx="128"
                      cy="128"
                      r="54"
                      stroke="#fbbf24"
                      strokeOpacity="0.18"
                      strokeWidth="0.8"
                    />
                    <line
                      x1="28"
                      y1="128"
                      x2="228"
                      y2="128"
                      stroke="#94a3b8"
                      strokeOpacity="0.14"
                      strokeWidth="0.75"
                    />
                    <line
                      x1="128"
                      y1="28"
                      x2="128"
                      y2="228"
                      stroke="#94a3b8"
                      strokeOpacity="0.14"
                      strokeWidth="0.75"
                    />
                  </g>

                  <circle
                    cx="128"
                    cy="128"
                    r="44"
                    fill={`url(#${uid}-coreGlow)`}
                    className="beam-spark-core"
                  />

                  {/* Beat 2 (1300-2850ms): Three Converging Goal Beams Sweep From Outer Rim to Center */}
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <path
                      pathLength={100}
                      d="M 30 58 Q 78 96 128 128"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="2.4"
                      className="beam-converge-ray"
                      style={{ '--beam-delay': '1320ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 224 44 Q 178 88 128 128"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="2.6"
                      className="beam-converge-ray"
                      style={{ '--beam-delay': '1560ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 128 228 Q 128 178 128 128"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="2.2"
                      className="beam-converge-ray"
                      style={{ '--beam-delay': '1800ms' } as React.CSSProperties}
                    />
                  </g>

                  {/* Beat 3 (2850-4500ms): Left Structural Arc & Right Radiant Trajectory Wing Draw Cleanly */}
                  <g strokeLinecap="round" strokeLinejoin="round">
                    {/* Left Outer Cyan Shield Rail */}
                    <path
                      pathLength={100}
                      d="M 44 70 L 44 174 C 72 178 97 188 122 206"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="4.2"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '2880ms', '--draw-dur': '1350ms' } as React.CSSProperties}
                    />
                    {/* Left Primary Golden Knowledge Frame */}
                    <path
                      pathLength={100}
                      d="M 55 82 L 55 48 C 82 51 104 63 119 80"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="5.8"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '3060ms', '--draw-dur': '1180ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 55 84 L 55 162 C 80 169 104 181 124 202"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="6.0"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '3200ms', '--draw-dur': '1250ms' } as React.CSSProperties}
                    />

                    {/* Right Aerodynamic Cyan Wing */}
                    <path
                      pathLength={100}
                      d="M 110 106 C 124 82 160 56 216 48 C 216 112 198 162 162 188 C 146 198 134 205 126 211"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="6.0"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '3140ms', '--draw-dur': '1380ms' } as React.CSSProperties}
                    />
                    {/* Right Golden Horizon Edge */}
                    <path
                      pathLength={100}
                      d="M 128 214 C 144 204 164 192 184 174 C 206 150 214 114 214 68"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="4.4"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '3420ms', '--draw-dur': '1150ms' } as React.CSSProperties}
                    />
                  </g>

                  {/* Beat 4 (4500-6000ms): Interlocking Gold & Cyan Core Beam Prism ('S' Nexus) */}
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <path
                      pathLength={100}
                      d="M 146 104 C 132 90 105 94 104 114 C 103 132 149 138 149 156 C 149 172 122 176 108 162"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="6.4"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '4520ms', '--draw-dur': '1200ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 140 106 C 126 98 115 104 115 116 C 115 123 122 127 128 131"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="4.2"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '4820ms', '--draw-dur': '950ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 131 138 C 138 143 141 151 138 159 C 133 168 118 168 111 159"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="4.2"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '4980ms', '--draw-dur': '950ms' } as React.CSSProperties}
                    />
                  </g>

                  {/* Beat 5 (6000-7450ms): Milestone Circuit Traces & Illuminated Node Terminals */}
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <path
                      pathLength={100}
                      d="M 106 76 L 78 64"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="2.8"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '5980ms', '--draw-dur': '720ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 110 150 L 72 128 L 72 103"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="2.6"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '6080ms', '--draw-dur': '800ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 142 135 L 210 53 M 176 95 L 176 74 M 164 109 L 192 94"
                      stroke={`url(#${uid}-cyanStroke)`}
                      strokeWidth="3.4"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '6180ms', '--draw-dur': '950ms' } as React.CSSProperties}
                    />
                    <path
                      pathLength={100}
                      d="M 148 162 L 172 150"
                      stroke={`url(#${uid}-goldStroke)`}
                      strokeWidth="2.6"
                      className="beam-emblem-stroke"
                      style={{ '--draw-delay': '6380ms', '--draw-dur': '700ms' } as React.CSSProperties}
                    />
                  </g>

                  {CIRCUIT_NODES.map((node, idx) => (
                    <circle
                      key={idx}
                      cx={node.cx}
                      cy={node.cy}
                      r={node.r}
                      fill="#050811"
                      stroke={node.color}
                      strokeWidth="2.5"
                      className="beam-node-lock"
                      style={
                        {
                          transformOrigin: `${node.cx}px ${node.cy}px`,
                          '--node-delay': node.delay,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </svg>
              )}

              {/* Beat 5 Concentric Optical Resonance Wave */}
              {isPainted && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div
                    className="w-[66%] h-[66%] rounded-full beam-resonance-wave"
                    style={{
                      border: '1.5px solid rgba(56, 189, 248, 0.72)',
                      boxShadow: '0 0 18px rgba(56, 189, 248, 0.35)',
                    }}
                  />
                </div>
              )}

              {/* Beat 6 (7450-8350ms): Specular Prism Sweep */}
              {isPainted && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full overflow-hidden z-20"
                >
                  <div
                    className="w-1/2 h-[145%] -top-[22%] relative story-subtle-shine"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.54) 48%, rgba(186,230,253,0.38) 66%, transparent 100%)',
                    }}
                  />
                </div>
              )}
            </div>

            {/* Beat 7 (8350-10000ms): Official GOALBEAM Medallion Crossfades on Exact Alignment & Glides */}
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
                  transform: showFinishedEmblem && isLogoReady ? 'scale(1)' : 'scale(0.95)',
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

        {/* Clean Title, 7-Beat Architectural Progress Ticks & Tabular Counter */}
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
