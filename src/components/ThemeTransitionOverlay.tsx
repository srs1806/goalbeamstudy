import React, { useId } from 'react';
import { ThemeMode } from '../types/tracker';

export interface ActiveModeTransition {
  key: number;
  targetTheme: ThemeMode;
  x: number;
  y: number;
  radius: number;
  manhattan: number;
  vw: number;
  vh: number;
  usesFallback?: boolean;
}

interface ThemeTransitionOverlayProps {
  transition: ActiveModeTransition | null;
}

const MODE_CLASS: Record<ThemeMode, string> = {
  dark: 'theme-fx-dusk',
  light: 'theme-fx-pearl',
  gold: 'theme-fx-amber',
  matrix: 'theme-fx-jade',
  cyberpunk: 'theme-fx-prism',
};

const OCTAGON_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function buildPolygonPoints(
  cx: number,
  cy: number,
  r: number,
  anglesDeg: number[]
): string {
  return anglesDeg
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return `${(cx + Math.cos(rad) * r).toFixed(2)},${(cy + Math.sin(rad) * r).toFixed(2)}`;
    })
    .join(' ');
}

export const ThemeTransitionOverlay: React.FC<ThemeTransitionOverlayProps> = ({ transition }) => {
  const uid = useId().replace(/:/g, '');
  if (!transition) return null;

  const { targetTheme, x, y, radius, manhattan, vw, vh, usesFallback } = transition;
  const modeClass = MODE_CLASS[targetTheme] || MODE_CLASS.dark;
  const fallbackClass = usesFallback ? 'theme-fx-fallback' : '';

  const safeW = Math.max(320, vw || 1280);
  const safeH = Math.max(320, vh || 720);
  const cx = safeW * 0.5;
  const cy = safeH * 0.5;
  // Base radius guaranteed completely inside [0..safeW, 0..safeH] so snapshots never clip edges
  const baseRadius = Math.max(110, Math.min(safeW, safeH) * 0.42);
  const scaleRadius = Math.max(1.2, radius / baseRadius);
  const scaleOctagon = Math.max(1.3, (radius * 1.12) / baseRadius);
  const scaleDiamond = Math.max(1.4, manhattan / baseRadius);

  const rootVars = {
    '--fx-x': `${x}px`,
    '--fx-y': `${y}px`,
    '--fx-dx': `${(x - cx).toFixed(2)}px`,
    '--fx-dy': `${(y - cy).toFixed(2)}px`,
    '--fx-scale-r': scaleRadius.toFixed(4),
    '--fx-scale-oct': scaleOctagon.toFixed(4),
    '--fx-scale-d': scaleDiamond.toFixed(4),
  } as React.CSSProperties;

  // Precompute Jade octagon geometry
  const octOuter = buildPolygonPoints(cx, cy, baseRadius, OCTAGON_ANGLES);
  const octInner = buildPolygonPoints(cx, cy, baseRadius * 0.87, OCTAGON_ANGLES);
  const octCore = buildPolygonPoints(cx, cy, baseRadius * 0.71, [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5]);

  // Precompute Prism diamond geometry
  const diaOuter = `${(cx + baseRadius).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + baseRadius).toFixed(2)} ${(cx - baseRadius).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy - baseRadius).toFixed(2)}`;
  const diaMid = `${(cx + baseRadius * 0.94).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + baseRadius * 0.94).toFixed(2)} ${(cx - baseRadius * 0.94).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy - baseRadius * 0.94).toFixed(2)}`;
  const diaInner = `${(cx + baseRadius * 0.84).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + baseRadius * 0.84).toFixed(2)} ${(cx - baseRadius * 0.84).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy - baseRadius * 0.84).toFixed(2)}`;

  // Precompute Amber 24-tick solar astrolabe spokes
  const astrolabeTicks = Array.from({ length: 24 }, (_, idx) => {
    const deg = idx * 15;
    const rad = (deg * Math.PI) / 180;
    const isCardinal = idx % 6 === 0;
    const r0 = baseRadius * (isCardinal ? 0.78 : 0.88);
    const r1 = baseRadius * 0.985;
    return {
      key: deg,
      isCardinal,
      x1: cx + Math.cos(rad) * r0,
      y1: cy + Math.sin(rad) * r0,
      x2: cx + Math.cos(rad) * r1,
      y2: cy + Math.sin(rad) * r1,
    };
  });

  // Precompute Prism 12 dispersion rays
  const prismRays = Array.from({ length: 12 }, (_, idx) => {
    const deg = idx * 30 + 15;
    const rad = (deg * Math.PI) / 180;
    const colors = ['#22d3ee', '#e879f9', '#fb7185', '#fde047'];
    return {
      key: deg,
      color: colors[idx % colors.length],
      x1: cx + Math.cos(rad) * (baseRadius * 0.16),
      y1: cy + Math.sin(rad) * (baseRadius * 0.16),
      x2: cx + Math.cos(rad) * (baseRadius * 0.98),
      y2: cy + Math.sin(rad) * (baseRadius * 0.98),
    };
  });

  // Precompute Dusk starlight meridian points
  const duskStars = Array.from({ length: 16 }, (_, idx) => {
    const deg = idx * 22.5 + 11.25;
    const rad = (deg * Math.PI) / 180;
    const rDist = baseRadius * (idx % 2 === 0 ? 0.92 : 0.78);
    return {
      key: deg,
      px: cx + Math.cos(rad) * rDist,
      py: cy + Math.sin(rad) * rDist,
      size: idx % 4 === 0 ? 3.4 : 2.1,
    };
  });

  // Precompute Pearl diagonal sunbeam blade coordinates inside [0..safeW, 0..safeH]
  const pearlTopX = safeW * 0.225;
  const pearlBotX = safeW * 0.775;
  const pearlSlopeDx = pearlBotX - pearlTopX; // +0.55 * safeW matches polygon clip-path slope!

  return (
    <div
      key={transition.key}
      aria-hidden="true"
      className={`theme-fx-root fixed inset-0 z-[2147483647] pointer-events-none overflow-hidden ${modeClass} ${fallbackClass}`}
      style={rootVars}
    >
      {/* Layer 1: Atmospheric Glow Wash */}
      <div className="theme-fx-glow-layer fixed inset-0 pointer-events-none" />

      {/* Layer 2: Primary Wavefront Crest (pixel-locked to View Transition boundary) */}
      <div className="theme-fx-ring-layer fixed inset-0 pointer-events-none">
        <svg
          width={safeW}
          height={safeH}
          viewBox={`0 0 ${safeW} ${safeH}`}
          fill="none"
          className="w-full h-full block"
        >
          <defs>
            <filter id={`${uid}-softGlow`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`${uid}-pearlBeam`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(186,230,253,0)" />
              <stop offset="32%" stopColor="rgba(224,242,254,0.45)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.96)" />
              <stop offset="68%" stopColor="rgba(253,230,138,0.48)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
            <linearGradient id={`${uid}-duskCorona`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
            <linearGradient id={`${uid}-amberRim`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
            <linearGradient id={`${uid}-jadeRim`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <linearGradient id={`${uid}-prismCyan`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#e879f9" />
            </linearGradient>
          </defs>

          {targetTheme === 'dark' && (
            <g filter={`url(#${uid}-softGlow)`}>
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius}
                stroke={`url(#${uid}-duskCorona)`}
                strokeWidth="3.5"
                strokeOpacity="0.95"
              />
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.965}
                stroke="#38bdf8"
                strokeWidth="12"
                strokeOpacity="0.16"
              />
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.91}
                stroke="#a5b4fc"
                strokeWidth="1.3"
                strokeDasharray="10 18"
                strokeOpacity="0.6"
              />
            </g>
          )}

          {targetTheme === 'light' && (
            <g>
              {/* Broad soft daylight caustic ribbon */}
              <polygon
                points={`${(pearlTopX - 110).toFixed(1)},0 ${(pearlTopX + 95).toFixed(1)},0 ${(pearlBotX + 95).toFixed(1)},${safeH} ${(pearlBotX - 110).toFixed(1)},${safeH}`}
                fill={`url(#${uid}-pearlBeam)`}
                opacity="0.72"
              />
              {/* Crisp white optical edge right on the moving curtain */}
              <line
                x1={pearlTopX}
                y1={0}
                x2={pearlBotX}
                y2={safeH}
                stroke="#ffffff"
                strokeWidth="4"
                strokeOpacity="0.95"
                filter={`url(#${uid}-softGlow)`}
              />
              {/* Fine opal-cyan secondary reflection */}
              <line
                x1={pearlTopX - pearlSlopeDx * 0.06}
                y1={0}
                x2={pearlBotX - pearlSlopeDx * 0.06}
                y2={safeH}
                stroke="#7dd3fc"
                strokeWidth="1.6"
                strokeOpacity="0.65"
              />
            </g>
          )}

          {targetTheme === 'gold' && (
            <g filter={`url(#${uid}-softGlow)`}>
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius}
                stroke={`url(#${uid}-amberRim)`}
                strokeWidth="3.6"
                strokeOpacity="0.96"
              />
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.955}
                stroke="#fbbf24"
                strokeWidth="14"
                strokeOpacity="0.18"
              />
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.87}
                stroke="#fde68a"
                strokeWidth="1.4"
                strokeDasharray="4 10"
                strokeOpacity="0.65"
              />
            </g>
          )}

          {targetTheme === 'matrix' && (
            <g filter={`url(#${uid}-softGlow)`}>
              <polygon
                points={octOuter}
                stroke={`url(#${uid}-jadeRim)`}
                strokeWidth="3.6"
                strokeLinejoin="round"
                strokeOpacity="0.96"
              />
              <polygon
                points={octOuter}
                stroke="#4ade80"
                strokeWidth="12"
                strokeLinejoin="round"
                strokeOpacity="0.18"
              />
              <polygon
                points={octInner}
                stroke="#86efac"
                strokeWidth="1.35"
                strokeDasharray="12 10"
                strokeLinejoin="round"
                strokeOpacity="0.62"
              />
            </g>
          )}

          {targetTheme === 'cyberpunk' && (
            <g filter={`url(#${uid}-softGlow)`}>
              <polygon
                points={diaOuter}
                stroke={`url(#${uid}-prismCyan)`}
                strokeWidth="4"
                strokeLinejoin="miter"
                strokeOpacity="0.98"
              />
              <polygon
                points={diaOuter}
                stroke="#22d3ee"
                strokeWidth="14"
                strokeOpacity="0.22"
              />
              <polygon
                points={diaMid}
                stroke="#e879f9"
                strokeWidth="2.2"
                strokeOpacity="0.78"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Layer 3: Counter-Rotating Optical Refraction / Dispersion Layer */}
      <div className="theme-fx-refract-layer fixed inset-0 pointer-events-none">
        <svg
          width={safeW}
          height={safeH}
          viewBox={`0 0 ${safeW} ${safeH}`}
          fill="none"
          className="w-full h-full block"
        >
          {targetTheme === 'dark' && (
            <g>
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.85}
                stroke="#6366f1"
                strokeWidth="1.5"
                strokeDasharray="36 22 8 22"
                strokeOpacity="0.68"
              />
              {duskStars.map((star) => (
                <circle
                  key={star.key}
                  cx={star.px}
                  cy={star.py}
                  r={star.size}
                  fill={star.key % 45 === 11.25 ? '#e0f2fe' : '#818cf8'}
                  fillOpacity="0.88"
                />
              ))}
            </g>
          )}

          {targetTheme === 'light' && (
            <g>
              {/* Soft frosted pearl-rose refraction band trailing the main blade */}
              <polygon
                points={`${(pearlTopX + 20).toFixed(1)},0 ${(pearlTopX + 165).toFixed(1)},0 ${(pearlBotX + 165).toFixed(1)},${safeH} ${(pearlBotX + 20).toFixed(1)},${safeH}`}
                fill="#e0f2fe"
                fillOpacity="0.26"
              />
              <line
                x1={pearlTopX + 75}
                y1={0}
                x2={pearlBotX + 75}
                y2={safeH}
                stroke="#bae6fd"
                strokeWidth="2"
                strokeOpacity="0.58"
              />
              <line
                x1={pearlTopX - 42}
                y1={0}
                x2={pearlBotX - 42}
                y2={safeH}
                stroke="#fde68a"
                strokeWidth="1.8"
                strokeOpacity="0.45"
              />
            </g>
          )}

          {targetTheme === 'gold' && (
            <g>
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.93}
                stroke="#fbbf24"
                strokeWidth="1.3"
                strokeDasharray="20 14"
                strokeOpacity="0.72"
              />
              {astrolabeTicks.map((t) => (
                <line
                  key={t.key}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.isCardinal ? '#fef08a' : '#f59e0b'}
                  strokeWidth={t.isCardinal ? 2.6 : 1.4}
                  strokeOpacity={t.isCardinal ? 0.92 : 0.65}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}

          {targetTheme === 'matrix' && (
            <g>
              <polygon
                points={octCore}
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeOpacity="0.75"
              />
              <circle
                cx={cx}
                cy={cy}
                r={baseRadius * 0.56}
                stroke="#6ee7b7"
                strokeWidth="1.4"
                strokeDasharray="8 14"
                strokeOpacity="0.58"
              />
            </g>
          )}

          {targetTheme === 'cyberpunk' && (
            <g>
              {/* Spectral RGB / Rose-Violet-Gold trailing dispersion diamond */}
              <polygon
                points={diaInner}
                stroke="#fb7185"
                strokeWidth="3.2"
                strokeOpacity="0.86"
              />
              <polygon
                points={diaMid}
                stroke="#fde047"
                strokeWidth="1.6"
                strokeDasharray="16 14"
                strokeOpacity="0.72"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Layer 4: Radial Dispersion Rays & Origin Spark */}
      <div className="theme-fx-rays-layer fixed inset-0 pointer-events-none">
        <svg
          width={safeW}
          height={safeH}
          viewBox={`0 0 ${safeW} ${safeH}`}
          fill="none"
          className="w-full h-full block"
        >
          {targetTheme === 'cyberpunk' &&
            prismRays.map((ray) => (
              <line
                key={ray.key}
                x1={ray.x1}
                y1={ray.y1}
                x2={ray.x2}
                y2={ray.y2}
                stroke={ray.color}
                strokeWidth="1.8"
                strokeOpacity="0.62"
                strokeLinecap="round"
              />
            ))}

          {(targetTheme === 'gold' || targetTheme === 'dark' || targetTheme === 'matrix') &&
            astrolabeTicks
              .filter((_, i) => i % 2 === 0)
              .map((t) => (
                <line
                  key={t.key}
                  x1={cx + (t.x1 - cx) * 0.35}
                  y1={cy + (t.y1 - cy) * 0.35}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={
                    targetTheme === 'gold'
                      ? '#fde047'
                      : targetTheme === 'matrix'
                      ? '#4ade80'
                      : '#38bdf8'
                  }
                  strokeWidth="1.2"
                  strokeOpacity="0.34"
                  strokeLinecap="round"
                />
              ))}
        </svg>
      </div>
    </div>
  );
};
