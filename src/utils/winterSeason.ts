import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';

/**
 * 20-day automatic seasonal window:
 * Starts Dec 23, 2026 00:00 IST and automatically turns off on Jan 12, 2027 00:00 IST.
 * After this window ends, all winter/Christmas elements vanish automatically with no manual changes.
 */
export const WINTER_SEASON_START_MS = Date.parse('2026-12-23T00:00:00+05:30');
export const WINTER_SEASON_END_MS = Date.parse('2027-01-12T00:00:00+05:30');

export function isWinterSeasonActive(now: number = Date.now()): boolean {
  return now >= WINTER_SEASON_START_MS && now < WINTER_SEASON_END_MS;
}

/**
 * React hook that tracks whether the 20-day winter/Christmas window is currently active.
 * Re-checks periodically so even a long-lived tab automatically reverts on Jan 12, 2027.
 */
export function useWinterSeasonActive(): boolean {
  const [active, setActive] = useState<boolean>(() => isWinterSeasonActive());

  useEffect(() => {
    const sync = () => setActive(isWinterSeasonActive());
    sync();

    const now = Date.now();
    const interval = window.setInterval(sync, 60_000);
    let cutoffTimer: number | undefined;

    if (now < WINTER_SEASON_END_MS) {
      const msUntilEnd = WINTER_SEASON_END_MS - now;
      // Only schedule direct timeout when within safe 32-bit timer range (~24.8 days)
      if (msUntilEnd < 2_147_000_000) {
        cutoffTimer = window.setTimeout(sync, msUntilEnd + 50);
      }
    }

    return () => {
      window.clearInterval(interval);
      if (cutoffTimer !== undefined) {
        window.clearTimeout(cutoffTimer);
      }
    };
  }, []);

  return active;
}

const CHRISTMAS_CONFETTI_COLORS = [
  '#dc2626', // holly red
  '#ef4444', // bright crimson
  '#15803d', // deep pine green
  '#16a34a', // evergreen
  '#f59e0b', // warm festive gold
  '#fde047', // star gold
  '#f8fafc', // crisp snow white
  '#bae6fd', // frosty ice blue
];

let cachedSnowflakeShape: confetti.Shape | null = null;
let snowflakeShapeAttempted = false;

function getChristmasSnowflakeShape(): confetti.Shape | null {
  if (snowflakeShapeAttempted) return cachedSnowflakeShape;
  snowflakeShapeAttempted = true;
  try {
    if (typeof confetti.shapeFromPath === 'function') {
      // Crisp 6-pointed snowflake silhouette for celebratory bursts
      cachedSnowflakeShape = confetti.shapeFromPath({
        path: 'M12 1 L13.5 6.2 L17.5 3.6 L15.4 8.2 L21.5 6.5 L17.8 10.6 L23 12 L17.8 13.4 L21.5 17.5 L15.4 15.8 L17.5 20.4 L13.5 17.8 L12 23 L10.5 17.8 L6.5 20.4 L8.6 15.8 L2.5 17.5 L6.2 13.4 L1 12 L6.2 10.6 L2.5 6.5 L8.6 8.2 L6.5 3.6 L10.5 6.2 Z',
      });
    }
  } catch {
    cachedSnowflakeShape = null;
  }
  return cachedSnowflakeShape;
}

/**
 * Drop-in replacement for canvas-confetti.
 * Automatically bursts Christmas-colored confetti & snowflakes during the 20-day winter window,
 * then reverts transparently to the caller's normal confetti options after Jan 12, 2027.
 */
export function fireCelebrationConfetti(options: confetti.Options = {}): void {
  if (!isWinterSeasonActive()) {
    confetti(options);
    return;
  }

  const flakeShape = getChristmasSnowflakeShape();
  const baseCount = options.particleCount ?? 80;
  const baseSpread = options.spread ?? 70;
  const origin = options.origin ?? { y: 0.6 };

  confetti({
    ...options,
    particleCount: Math.round(baseCount * 0.9),
    spread: Math.max(baseSpread, 75),
    origin,
    colors: CHRISTMAS_CONFETTI_COLORS,
    shapes: ['circle', 'square'],
    scalar: 1,
  });

  if (flakeShape) {
    confetti({
      particleCount: Math.max(14, Math.round(baseCount * 0.25)),
      spread: Math.max(baseSpread + 10, 82),
      origin,
      colors: ['#ffffff', '#e0f2fe', '#bae6fd', '#fde68a'],
      shapes: [flakeShape],
      scalar: 1.55,
      gravity: 0.72,
      ticks: 240,
      drift: (Math.random() - 0.5) * 0.5,
    });
  }
}
