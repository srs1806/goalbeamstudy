import React, { useId } from 'react';

interface FireFlameProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showEmbers?: boolean;
  streakCount?: number;
}

export type StreakFlameTier = 'starter' | 'warming' | 'blazing' | 'inferno';

export function getStreakFlameTier(streakCount: number = 0): StreakFlameTier {
  if (streakCount >= 30) return 'inferno';
  if (streakCount >= 7) return 'blazing';
  if (streakCount >= 3) return 'warming';
  return 'starter';
}

/**
 * Animated Vector Fire Flame with organic multi-layer waving, licking motion.
 * Scales intensity, speed, glow halo, and rising embers dynamically with streak count,
 * and uses transform-box: fill-box so every tongue waves visibly even at xs badge size.
 */
export const FireFlame: React.FC<FireFlameProps> = ({
  className = '',
  size = 'md',
  showEmbers = true,
  streakCount = 0,
}) => {
  const uniqueId = useId().replace(/:/g, '_');
  const tier = getStreakFlameTier(streakCount);

  const sizeMap = {
    xs: 'w-4 h-5',
    sm: 'w-5 h-6',
    md: 'w-6 h-7',
    lg: 'w-8 h-10',
    xl: 'w-12 h-14',
  };

  const emberCount =
    !showEmbers ? 0 : tier === 'inferno' ? 4 : tier === 'blazing' ? 3 : tier === 'warming' ? 2 : 1;

  const palette =
    tier === 'inferno'
      ? {
          outer: ['#991b1b', '#dc2626', '#fb923c'],
          mid: ['#ea580c', '#f59e0b', '#fde047'],
          core: ['#fbbf24', '#fef08a', '#ffffff'],
          glow: 'drop-shadow(0 0 10px rgba(239, 68, 68, 0.95)) drop-shadow(0 -2px 6px rgba(251, 191, 36, 0.85))',
        }
      : tier === 'blazing'
      ? {
          outer: ['#b91c1c', '#ea580c', '#f97316'],
          mid: ['#ea580c', '#f59e0b', '#fde047'],
          core: ['#f59e0b', '#fef08a', '#ffffff'],
          glow: 'drop-shadow(0 0 9px rgba(249, 115, 22, 0.95)) drop-shadow(0 -1px 4px rgba(253, 224, 71, 0.7))',
        }
      : tier === 'warming'
      ? {
          outer: ['#dc2626', '#ea580c', '#fb923c'],
          mid: ['#f97316', '#f59e0b', '#fbbf24'],
          core: ['#f59e0b', '#fde047', '#fef9c3'],
          glow: 'drop-shadow(0 0 7px rgba(249, 115, 22, 0.85))',
        }
      : {
          outer: ['#ea580c', '#f97316', '#fb923c'],
          mid: ['#f97316', '#fbbf24', '#fde047'],
          core: ['#fbbf24', '#fef08a', '#ffffff'],
          glow: 'drop-shadow(0 0 5px rgba(251, 146, 60, 0.78))',
        };

  return (
    <div
      data-flame-tier={tier}
      className={`relative inline-flex items-center justify-center select-none overflow-visible fire-flame-shell fire-tier-${tier} ${className}`}
    >
      {/* Rising Embers scaled by streak tier */}
      {emberCount > 0 && (
        <div className="absolute inset-0 pointer-events-none overflow-visible">
          <span className="fire-ember-particle ember-1" />
          {emberCount >= 2 && <span className="fire-ember-particle ember-2" />}
          {emberCount >= 3 && <span className="fire-ember-particle ember-3" />}
          {emberCount >= 4 && <span className="fire-ember-particle ember-4" />}
        </div>
      )}

      {/* Primary Animated Multi-Tongue Flame SVG */}
      <svg
        viewBox="0 0 32 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${sizeMap[size]} fire-flame-movement fire-svg-${tier} select-none overflow-visible`}
        style={{ filter: palette.glow }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`fireOuter_${uniqueId}`} x1="16" y1="38" x2="16" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.outer[0]} />
            <stop offset="52%" stopColor={palette.outer[1]} />
            <stop offset="100%" stopColor={palette.outer[2]} />
          </linearGradient>

          <linearGradient id={`fireMid_${uniqueId}`} x1="16" y1="37" x2="16" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.mid[0]} />
            <stop offset="58%" stopColor={palette.mid[1]} />
            <stop offset="100%" stopColor={palette.mid[2]} />
          </linearGradient>

          <linearGradient id={`fireCore_${uniqueId}`} x1="16" y1="36" x2="16" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.core[0]} />
            <stop offset="58%" stopColor={palette.core[1]} />
            <stop offset="100%" stopColor={palette.core[2]} />
          </linearGradient>
        </defs>

        {/* Outer Main Burning Body */}
        <path
          className="fire-tongue-outer"
          d="M16 2C16 2 8 12.5 8 21C8 27 11.4 33 16 38C20.6 33 24 27 24 21C24 12.5 16 2 16 2Z"
          fill={`url(#fireOuter_${uniqueId})`}
        />

        {/* Left Independent Wave Lick */}
        <path
          className="fire-tongue-left"
          d="M15.5 7.5C11.8 13.5 6.8 18.2 7.2 24.5C7.5 29.2 10.8 34 16 38C12.2 33 10.8 27.6 12 24C13 20.6 15.6 15 15.5 7.5Z"
          fill={`url(#fireOuter_${uniqueId})`}
          opacity="0.96"
        />

        {/* Right Independent Wave Lick */}
        <path
          className="fire-tongue-right"
          d="M16.5 6C19.6 12.2 25.2 17.5 24.8 23.8C24.5 28.8 21.2 34 16 38C19.6 33 21.4 27.8 20.2 23.6C19.2 19.6 16.6 14 16.5 6Z"
          fill={`url(#fireOuter_${uniqueId})`}
          opacity="0.96"
        />

        {/* Middle Vibrant Golden Flame Tongue */}
        <path
          className="fire-tongue-mid"
          d="M16 11.5C13.5 16 10.5 21 10.5 26.2C10.5 31.2 12.8 35.2 16 37.2C19.2 35.2 21.5 31.2 21.5 26.2C21.5 21 18.5 16 16 11.5Z"
          fill={`url(#fireMid_${uniqueId})`}
        />

        {/* Hot Intense Yellow-White Core */}
        <path
          className="fire-tongue-core"
          d="M16 19.5C14.7 22.8 12.8 26 12.8 29.2C12.8 32.8 14.3 35.2 16 36.2C17.7 35.2 19.2 32.8 19.2 29.2C19.2 26 17.3 22.8 16 19.5Z"
          fill={`url(#fireCore_${uniqueId})`}
        />
      </svg>
    </div>
  );
};
