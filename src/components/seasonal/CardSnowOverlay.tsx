import React from 'react';
import { useWinterSeasonActive } from '../../utils/winterSeason';

export type SnowCapVariant = 'hero' | 'left' | 'center' | 'right' | 'wide' | 'compact';

interface CardSnowCapProps {
  variant?: SnowCapVariant;
  className?: string;
}

const CAP_PATHS: Record<
  SnowCapVariant,
  {
    viewBox: string;
    body: string;
    highlight: string;
    shadow: string;
    puffs: Array<{ cx: number; cy: number; rx: number; ry: number }>;
  }
> = {
  hero: {
    viewBox: '0 0 1200 28',
    body: 'M0 10 C32 2, 72 1, 118 8 C164 15, 204 4, 260 6 C322 8, 366 15, 430 9 C496 3, 548 11, 610 10 C678 9, 724 2, 790 6 C856 10, 908 16, 974 8 C1042 1, 1094 5, 1146 9 C1172 11, 1188 8, 1200 11 L1200 0 L0 0 Z',
    highlight:
      'M8 8 C40 1, 82 1, 124 7 C170 13, 212 3, 266 5 C330 7, 376 12, 438 7 C502 2, 556 9, 618 8 C684 7, 730 1, 796 5 C860 9, 912 13, 978 6 C1044 0, 1098 4, 1150 8',
    shadow:
      'M0 11 C36 5, 76 4, 120 11 C166 18, 206 7, 262 9 C324 11, 368 18, 432 12 C498 6, 550 14, 612 13 C680 12, 726 5, 792 9 C858 13, 910 19, 976 11 C1044 4, 1096 8, 1148 12 C1174 14, 1189 11, 1200 14',
    puffs: [
      { cx: 88, cy: 13, rx: 14, ry: 5.5 },
      { cx: 196, cy: 11, rx: 9, ry: 3.8 },
      { cx: 382, cy: 14, rx: 11, ry: 4.5 },
      { cx: 616, cy: 12, rx: 10, ry: 4.2 },
      { cx: 896, cy: 15, rx: 12, ry: 5 },
      { cx: 1098, cy: 11, rx: 11, ry: 4.2 },
    ],
  },
  left: {
    viewBox: '0 0 400 22',
    body: 'M0 11 C24 2, 62 1, 104 9 C144 16, 178 4, 232 6 C276 8, 312 13, 354 7 C376 4, 390 6, 400 9 L400 0 L0 0 Z',
    highlight: 'M6 9 C30 1, 68 1, 108 7 C148 13, 184 3, 236 5 C280 7, 316 11, 358 5',
    shadow: 'M0 12 C26 5, 64 4, 106 12 C146 19, 180 7, 234 9 C278 11, 314 16, 356 10 C378 7, 391 9, 400 12',
    puffs: [
      { cx: 52, cy: 11, rx: 11, ry: 4.2 },
      { cx: 214, cy: 10, rx: 9, ry: 3.6 },
      { cx: 342, cy: 11, rx: 8, ry: 3.4 },
    ],
  },
  center: {
    viewBox: '0 0 400 22',
    body: 'M0 8 C26 5, 58 12, 98 7 C146 1, 198 1, 250 9 C294 16, 336 4, 376 8 C388 9, 395 10, 400 9 L400 0 L0 0 Z',
    highlight: 'M8 7 C34 4, 62 10, 102 5 C150 0, 202 1, 254 7 C298 13, 340 3, 380 7',
    shadow: 'M0 10 C28 7, 60 15, 100 10 C148 4, 200 4, 252 12 C296 19, 338 7, 378 11 C389 12, 396 13, 400 12',
    puffs: [
      { cx: 92, cy: 11, rx: 9, ry: 3.6 },
      { cx: 192, cy: 12, rx: 12, ry: 4.5 },
      { cx: 318, cy: 11, rx: 10, ry: 3.8 },
    ],
  },
  right: {
    viewBox: '0 0 400 22',
    body: 'M0 9 C22 4, 60 3, 102 10 C148 17, 192 6, 240 8 C284 10, 322 1, 366 6 C382 8, 392 10, 400 12 L400 0 L0 0 Z',
    highlight: 'M10 8 C32 3, 66 2, 108 8 C154 14, 196 5, 244 7 C288 9, 326 1, 370 5',
    shadow: 'M0 11 C24 7, 62 6, 104 13 C150 20, 194 9, 242 11 C286 13, 324 4, 368 9 C383 11, 393 13, 400 15',
    puffs: [
      { cx: 68, cy: 11, rx: 9, ry: 3.8 },
      { cx: 174, cy: 12, rx: 10, ry: 4 },
      { cx: 344, cy: 11, rx: 11, ry: 4.2 },
    ],
  },
  wide: {
    viewBox: '0 0 1200 24',
    body: 'M0 9 C42 2, 92 2, 146 9 C202 16, 258 3, 326 6 C394 9, 444 15, 514 8 C584 1, 646 9, 718 10 C790 11, 848 2, 916 6 C982 10, 1038 16, 1104 8 C1148 3, 1178 6, 1200 10 L1200 0 L0 0 Z',
    highlight:
      'M10 7 C52 1, 100 1, 152 7 C208 13, 264 2, 332 5 C400 8, 450 12, 520 6 C590 0, 652 7, 724 8 C796 9, 854 1, 922 5 C988 9, 1044 13, 1110 6',
    shadow:
      'M0 11 C44 5, 94 5, 148 12 C204 19, 260 6, 328 9 C396 12, 446 18, 516 11 C586 4, 648 12, 720 13 C792 14, 850 5, 918 9 C984 13, 1040 19, 1106 11 C1150 6, 1180 9, 1200 13',
    puffs: [
      { cx: 120, cy: 12, rx: 12, ry: 4.4 },
      { cx: 342, cy: 11, rx: 11, ry: 4 },
      { cx: 586, cy: 12, rx: 10, ry: 4 },
      { cx: 834, cy: 12, rx: 11, ry: 4.2 },
      { cx: 1084, cy: 12, rx: 12, ry: 4.2 },
    ],
  },
  compact: {
    viewBox: '0 0 280 18',
    body: 'M0 8 C22 1, 56 1, 92 7 C126 13, 156 2, 198 5 C232 8, 258 3, 280 9 L280 0 L0 0 Z',
    highlight: 'M6 6 C28 1, 60 1, 96 6 C130 11, 160 2, 202 4 C236 7, 260 2, 276 7',
    shadow: 'M0 9 C24 4, 58 4, 94 10 C128 15, 158 5, 200 8 C234 10, 260 5, 280 11',
    puffs: [
      { cx: 54, cy: 9, rx: 8, ry: 3.2 },
      { cx: 186, cy: 9, rx: 7, ry: 3 },
    ],
  },
};

/**
 * Sculpted soft snowdrift resting cleanly on the top edge of a card.
 * Pure pointer-events-none SVG decoration; vanishes automatically after Jan 12, 2027.
 */
export const CardSnowCap: React.FC<CardSnowCapProps> = ({ variant = 'left', className = '' }) => {
  const active = useWinterSeasonActive();
  if (!active) return null;

  const cfg = CAP_PATHS[variant];
  const gradId = `card-snow-grad-${variant}`;
  const heightClass =
    variant === 'hero'
      ? 'h-5 sm:h-6'
      : variant === 'wide'
      ? 'h-4 sm:h-5'
      : variant === 'compact'
      ? 'h-3'
      : 'h-4 sm:h-[18px]';

  return (
    <span
      aria-hidden="true"
      className={`winter-snow-cap pointer-events-none absolute -top-[1px] left-0 right-0 z-20 overflow-hidden rounded-t-[inherit] select-none ${heightClass} ${className}`}
    >
      <svg
        viewBox={cfg.viewBox}
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="68%" stopColor="#eff8ff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#cfe6f7" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        {/* Subtle frosty underside rim so snow reads clearly on both Dusk and Pearl cards */}
        <path
          d={cfg.shadow}
          fill="none"
          stroke="rgba(148, 184, 214, 0.55)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Main sculpted snow bank */}
        <path d={cfg.body} fill={`url(#${gradId})`} />
        {/* Rounded snow puffs along the drift edge */}
        {cfg.puffs.map((p, idx) => (
          <ellipse
            key={idx}
            cx={p.cx}
            cy={p.cy}
            rx={p.rx}
            ry={p.ry}
            fill="rgba(240, 249, 255, 0.88)"
          />
        ))}
        {/* Crisp top highlight ridge */}
        <path
          d={cfg.highlight}
          fill="none"
          stroke="rgba(255, 255, 255, 0.96)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
};

interface FlakeSpec {
  left: string;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  opacity: number;
  spin: number;
}

const SECTION_FLAKES: FlakeSpec[] = [
  { left: '3%', size: 13, duration: 7.4, delay: -1.2, driftX: 16, opacity: 0.92, spin: 180 },
  { left: '11%', size: 10, duration: 6.2, delay: -4.1, driftX: -12, opacity: 0.8, spin: -140 },
  { left: '19%', size: 15, duration: 8.6, delay: -2.8, driftX: 18, opacity: 0.94, spin: 210 },
  { left: '28%', size: 11, duration: 6.8, delay: -5.2, driftX: -14, opacity: 0.82, spin: -160 },
  { left: '37%', size: 14, duration: 7.9, delay: -0.6, driftX: 12, opacity: 0.9, spin: 190 },
  { left: '46%', size: 10, duration: 6.4, delay: -3.4, driftX: -16, opacity: 0.78, spin: -180 },
  { left: '54%', size: 16, duration: 9.1, delay: -1.9, driftX: 14, opacity: 0.95, spin: 220 },
  { left: '63%', size: 11, duration: 7.1, delay: -4.8, driftX: -10, opacity: 0.84, spin: -150 },
  { left: '72%', size: 13, duration: 8.2, delay: -2.1, driftX: 18, opacity: 0.9, spin: 170 },
  { left: '81%', size: 10, duration: 6.6, delay: -5.6, driftX: -14, opacity: 0.82, spin: -195 },
  { left: '89%', size: 14, duration: 7.7, delay: -0.9, driftX: 12, opacity: 0.92, spin: 200 },
  { left: '95%', size: 11, duration: 6.9, delay: -3.7, driftX: -16, opacity: 0.84, spin: -165 },
];

const HERO_FLAKES: FlakeSpec[] = [
  { left: '5%', size: 13, duration: 6.6, delay: -0.8, driftX: 14, opacity: 0.9, spin: 180 },
  { left: '16%', size: 10, duration: 5.8, delay: -3.2, driftX: -10, opacity: 0.78, spin: -150 },
  { left: '29%', size: 14, duration: 7.5, delay: -1.9, driftX: 16, opacity: 0.88, spin: 200 },
  { left: '43%', size: 11, duration: 6.1, delay: -4.5, driftX: -12, opacity: 0.82, spin: -170 },
  { left: '58%', size: 15, duration: 8.0, delay: -2.6, driftX: 12, opacity: 0.92, spin: 210 },
  { left: '71%', size: 10, duration: 6.3, delay: -5.1, driftX: -14, opacity: 0.8, spin: -160 },
  { left: '84%', size: 13, duration: 7.2, delay: -1.1, driftX: 15, opacity: 0.88, spin: 185 },
  { left: '94%', size: 11, duration: 6.0, delay: -3.8, driftX: -12, opacity: 0.82, spin: -190 },
];

const SnowflakeGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="block"
  >
    {/* Detailed 6-armed crystalline snowflake */}
    <g
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="3.34" y1="7" x2="20.66" y2="17" />
      <line x1="20.66" y1="7" x2="3.34" y2="17" />
      {/* Branchlets */}
      <path d="M9.6 4.6L12 7L14.4 4.6" />
      <path d="M9.6 19.4L12 17L14.4 19.4" />
      <path d="M4.4 10.2L7.7 9.5L6.8 6.2" />
      <path d="M19.6 13.8L16.3 14.5L17.2 17.8" />
      <path d="M17.2 6.2L16.3 9.5L19.6 10.2" />
      <path d="M6.8 17.8L7.7 14.5L4.4 13.8" />
    </g>
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

interface CardSectionSnowfallProps {
  /** 'section' drops snowflakes over the full cards band; 'hero' is tuned for the top welcome card */
  density?: 'hero' | 'section';
  className?: string;
}

/**
 * Detailed crystalline snowflakes gently drifting down onto the top of the cards section.
 * Uses compositor-only transform/opacity animations and respects prefers-reduced-motion.
 */
export const CardSectionSnowfall: React.FC<CardSectionSnowfallProps> = ({
  density = 'section',
  className = '',
}) => {
  const active = useWinterSeasonActive();
  if (!active) return null;

  const flakes = density === 'hero' ? HERO_FLAKES : SECTION_FLAKES;

  return (
    <div
      aria-hidden="true"
      className={`winter-card-snowfall pointer-events-none select-none overflow-hidden ${
        density === 'hero'
          ? 'absolute inset-x-0 top-0 h-28 z-10 rounded-t-[inherit]'
          : 'absolute -top-6 left-0 right-0 h-44 z-30'
      } ${className}`}
    >
      {flakes.map((flake, idx) => (
        <span
          key={idx}
          className="winter-card-flake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              '--flake-drift-x': `${flake.driftX}px`,
              '--flake-opacity': `${flake.opacity}`,
              '--flake-spin': `${flake.spin}deg`,
              '--flake-fall-distance': density === 'hero' ? '106px' : '168px',
            } as React.CSSProperties
          }
        >
          <SnowflakeGlyph size={flake.size} />
        </span>
      ))}
    </div>
  );
};
