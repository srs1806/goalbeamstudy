import React from 'react';
import { useWinterSeasonActive } from '../../utils/winterSeason';

type BulbColorKey = 'gold' | 'red' | 'green' | 'blue' | 'amber';

interface BulbStyle {
  core: string;
  body: string;
  halo: string;
}

const BULB_PALETTE: Record<BulbColorKey, BulbStyle> = {
  gold: {
    core: '#fffbeb',
    body: '#fde047',
    halo: 'rgba(250, 204, 21, 0.72)',
  },
  red: {
    core: '#ffe4e6',
    body: '#f43f5e',
    halo: 'rgba(244, 63, 94, 0.68)',
  },
  green: {
    core: '#ecfdf5',
    body: '#34d399',
    halo: 'rgba(52, 211, 153, 0.68)',
  },
  blue: {
    core: '#f0f9ff',
    body: '#38bdf8',
    halo: 'rgba(56, 189, 248, 0.68)',
  },
  amber: {
    core: '#fff7ed',
    body: '#fb923c',
    halo: 'rgba(251, 146, 60, 0.7)',
  },
};

const COLOR_SEQUENCE: BulbColorKey[] = ['gold', 'red', 'green', 'blue', 'amber'];

interface BulbPoint {
  x: number;
  y: number;
  angle: number;
  color: BulbColorKey;
  phase: 0 | 1 | 2;
  delay: number;
}

function buildScallopBulbs(width: number, count: number, swagDepth: number, baseY: number): BulbPoint[] {
  const bulbs: BulbPoint[] = [];
  const step = width / count;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = (i + 0.5) * step;
    // 4 smooth festoon swags across full width
    const swagPhase = (t * 4) % 1;
    const sag = Math.sin(swagPhase * Math.PI) * swagDepth;
    const slope = Math.cos(swagPhase * Math.PI) * 14;
    bulbs.push({
      x,
      y: baseY + sag,
      angle: Math.max(-18, Math.min(18, -slope)),
      color: COLOR_SEQUENCE[i % COLOR_SEQUENCE.length],
      phase: (i % 3) as 0 | 1 | 2,
      delay: ((i * 0.37) % 2.6),
    });
  }
  return bulbs;
}

function buildScallopPath(width: number, swags: number, swagDepth: number, baseY: number): string {
  const swagWidth = width / swags;
  let d = `M 0 ${baseY}`;
  for (let i = 0; i < swags; i++) {
    const startX = i * swagWidth;
    const midX = startX + swagWidth / 2;
    const endX = startX + swagWidth;
    d += ` Q ${midX} ${baseY + swagDepth * 2} ${endX} ${baseY}`;
  }
  return d;
}

export type FairyLightsVariant = 'header' | 'bottom-nav' | 'section-divider';

interface FestiveFairyLightsProps {
  variant?: FairyLightsVariant;
  className?: string;
}

/**
 * Classic warm Christmas tree glowing string lights with curved pine cord and gently twinkling bulbs.
 * Automatically disappears when the 20-day winter season window ends.
 */
export const FestiveFairyLights: React.FC<FestiveFairyLightsProps> = ({
  variant = 'header',
  className = '',
}) => {
  const active = useWinterSeasonActive();
  if (!active) return null;

  if (variant === 'bottom-nav') {
    const count = 18;
    const width = 1200;
    const bulbs = buildScallopBulbs(width, count, 2.5, 4);

    return (
      <div
        aria-hidden="true"
        className={`festive-fairy-strand festive-fairy-bottom pointer-events-none select-none absolute -top-[7px] left-0 right-0 h-[14px] overflow-visible z-20 ${className}`}
      >
        <div className="w-full h-full flex items-center justify-between px-3 sm:px-8 max-w-5xl mx-auto">
          {bulbs.map((bulb, idx) => {
            const palette = BULB_PALETTE[bulb.color];
            return (
              <span
                key={idx}
                className={`festive-micro-bulb festive-twinkle-${bulb.phase}`}
                style={
                  {
                    '--bulb-body': palette.body,
                    '--bulb-core': palette.core,
                    '--bulb-halo': palette.halo,
                    animationDelay: `${bulb.delay.toFixed(2)}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'section-divider') {
    const width = 1200;
    const wire = buildScallopPath(width, 4, 8, 3);
    const bulbs = buildScallopBulbs(width, 20, 8, 3);

    return (
      <div
        aria-hidden="true"
        className={`festive-fairy-strand pointer-events-none select-none relative w-full h-7 overflow-visible ${className}`}
      >
        <svg
          viewBox="0 0 1200 28"
          preserveAspectRatio="none"
          className="w-full h-full block overflow-visible"
        >
          <path
            d={wire}
            fill="none"
            stroke="var(--festive-wire-color, #1e3a2f)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.82"
          />
        </svg>
        <div className="absolute inset-0">
          {bulbs.map((bulb, idx) => {
            const palette = BULB_PALETTE[bulb.color];
            return (
              <span
                key={idx}
                className={`festive-bulb festive-bulb-sm festive-twinkle-${bulb.phase}`}
                style={
                  {
                    left: `${(bulb.x / width) * 100}%`,
                    top: `${bulb.y}px`,
                    transform: `translate(-50%, 0) rotate(${bulb.angle.toFixed(1)}deg)`,
                    '--bulb-body': palette.body,
                    '--bulb-core': palette.core,
                    '--bulb-halo': palette.halo,
                    animationDelay: `${bulb.delay.toFixed(2)}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      </div>
    );
  }

  // Default: 'header' — full-width draped string lights tucked cleanly along the bottom border of the pinned Header
  const width = 1440;
  const wire = buildScallopPath(width, 5, 9, 2);
  const bulbCount = 26;
  const step = width / bulbCount;
  const headerBulbs: BulbPoint[] = Array.from({ length: bulbCount }, (_, i) => {
    const t = (i + 0.5) / bulbCount;
    const swagPhase = (t * 5) % 1;
    const sag = Math.sin(swagPhase * Math.PI) * 9;
    const slope = Math.cos(swagPhase * Math.PI) * 16;
    return {
      x: (i + 0.5) * step,
      y: 2 + sag,
      angle: Math.max(-18, Math.min(18, -slope)),
      color: COLOR_SEQUENCE[i % COLOR_SEQUENCE.length],
      phase: (i % 3) as 0 | 1 | 2,
      delay: (i * 0.31) % 2.8,
    };
  });

  return (
    <div
      aria-hidden="true"
      className={`festive-fairy-strand festive-fairy-header pointer-events-none select-none absolute left-0 right-0 -bottom-[22px] h-[24px] overflow-visible z-40 ${className}`}
    >
      {/* Curved pine garland wire */}
      <svg
        viewBox={`0 0 ${width} 24`}
        preserveAspectRatio="none"
        className="w-full h-full block overflow-visible"
      >
        <path
          d={wire}
          fill="none"
          stroke="var(--festive-wire-color, #1e3a2f)"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>

      {/* Glowing tear-drop bulbs anchored along the curved wire (using HTML spans so bulbs never stretch horizontally) */}
      <div className="absolute inset-0">
        {headerBulbs.map((bulb, idx) => {
          const palette = BULB_PALETTE[bulb.color];
          const hideOnNarrow = idx % 2 === 1 ? 'hidden sm:block' : 'block';
          return (
            <span
              key={idx}
              className={`festive-bulb festive-twinkle-${bulb.phase} ${hideOnNarrow}`}
              style={
                {
                  left: `${(bulb.x / width) * 100}%`,
                  top: `${bulb.y}px`,
                  transform: `translate(-50%, -1px) rotate(${bulb.angle.toFixed(1)}deg)`,
                  '--bulb-body': palette.body,
                  '--bulb-core': palette.core,
                  '--bulb-halo': palette.halo,
                  animationDelay: `${bulb.delay.toFixed(2)}s`,
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>
    </div>
  );
};
