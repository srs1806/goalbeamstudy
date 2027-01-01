import React, { useEffect, useRef } from 'react';
import { ThemeMode } from '../types/tracker';

export interface ActiveModeTransition {
  key: number;
  fromTheme: ThemeMode;
  targetTheme: ThemeMode;
  originX: number;
  originY: number;
  maxRadius: number;
  durationMs: number;
}

interface ThemeTransitionOverlayProps {
  transition: ActiveModeTransition | null;
}

/**
 * Lightweight 60fps concentric Eclipse/Dawn Iris wave anchored to the GOALBEAM logo.
 * Pairs with the GPU-composited View Transitions clip-path circle wipe for a smooth,
 * uninterrupted mode switch with zero heavy particle loops or shadowBlur lag.
 */
export const ThemeTransitionOverlay: React.FC<ThemeTransitionOverlayProps> = ({ transition }) => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const flareRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!transition) return;

    const { originX, originY, maxRadius, durationMs } = transition;
    const diameter = Math.ceil(maxRadius * 2.08);
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const animations: Animation[] = [];

    // Primary luminous horizon wave expanding seamlessly with the clip-path edge
    if (ringRef.current && typeof ringRef.current.animate === 'function') {
      const ringAnim = ringRef.current.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.01)', opacity: 0.92 },
          { transform: 'translate(-50%, -50%) scale(0.45)', opacity: 0.68, offset: 0.42 },
          { transform: 'translate(-50%, -50%) scale(1.04)', opacity: 0 },
        ],
        { duration: durationMs, easing, fill: 'forwards' }
      );
      animations.push(ringAnim);
    }

    // Secondary soft inner echo ring for tactile depth
    if (haloRef.current && typeof haloRef.current.animate === 'function') {
      const haloAnim = haloRef.current.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.01)', opacity: 0.72 },
          { transform: 'translate(-50%, -50%) scale(0.32)', opacity: 0.44, offset: 0.46 },
          { transform: 'translate(-50%, -50%) scale(0.88)', opacity: 0 },
        ],
        { duration: Math.round(durationMs * 0.92), delay: 55, easing, fill: 'forwards' }
      );
      animations.push(haloAnim);
    }

    // Brief specular origin burst right at the GOALBEAM logo center
    if (flareRef.current && typeof flareRef.current.animate === 'function') {
      const flareAnim = flareRef.current.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.35) rotate(0deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(1.18) rotate(32deg)', opacity: 0.95, offset: 0.22 },
          { transform: 'translate(-50%, -50%) scale(1.65) rotate(72deg)', opacity: 0 },
        ],
        { duration: Math.min(620, Math.round(durationMs * 0.68)), easing, fill: 'forwards' }
      );
      animations.push(flareAnim);
    }

    return () => {
      animations.forEach((anim) => {
        try {
          anim.cancel();
        } catch {
          // ignore
        }
      });
    };
  }, [transition?.key, transition?.originX, transition?.originY, transition?.maxRadius, transition?.durationMs]);

  if (!transition) return null;

  const toLight = transition.targetTheme === 'light';
  const diameter = Math.ceil(transition.maxRadius * 2.08);
  const posStyle: React.CSSProperties = {
    left: `${transition.originX}px`,
    top: `${transition.originY}px`,
  };

  return (
    <div
      key={transition.key}
      aria-hidden="true"
      className="theme-iris-overlay fixed inset-0 z-[2147483647] pointer-events-none overflow-hidden"
    >
      {/* Expanding Horizon Iris Ring */}
      <div
        ref={ringRef}
        style={{
          ...posStyle,
          width: `${diameter}px`,
          height: `${diameter}px`,
        }}
        className={`theme-iris-ring ${toLight ? 'is-to-light' : 'is-to-dark'}`}
      />

      {/* Soft Inner Prism Echo Ring */}
      <div
        ref={haloRef}
        style={{
          ...posStyle,
          width: `${Math.round(diameter * 0.86)}px`,
          height: `${Math.round(diameter * 0.86)}px`,
        }}
        className={`theme-iris-echo ${toLight ? 'is-to-light' : 'is-to-dark'}`}
      />

      {/* Crisp Origin Flare Anchored at the Brand Logo */}
      <div
        ref={flareRef}
        style={posStyle}
        className={`theme-iris-origin-flare ${toLight ? 'is-to-light' : 'is-to-dark'}`}
      />
    </div>
  );
};
