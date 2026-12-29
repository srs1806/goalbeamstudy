import React, { useEffect, useId, useState } from 'react';
import { ThemeMode } from '../types/tracker';
import { getThemeIdentity } from '../data/themesCatalog';
import { Logo } from './Logo';

export type ModeTransitionPhase =
  | 'launching'
  | 'shine'
  | 'settle'
  | 'returning'
  | 'handoff';

export interface ActiveModeTransition {
  key: number;
  fromTheme: ThemeMode;
  targetTheme: ThemeMode;
  phase: ModeTransitionPhase;
  isCrossFaded: boolean;
  baseSize: number;
  startDx: number;
  startDy: number;
  startScale: number;
  endDx: number;
  endDy: number;
  endScale: number;
}

interface ThemeTransitionOverlayProps {
  transition: ActiveModeTransition | null;
}

export const ThemeTransitionOverlay: React.FC<ThemeTransitionOverlayProps> = ({ transition }) => {
  const uid = useId().replace(/:/g, '');
  const [hasLaunchedFrame, setHasLaunchedFrame] = useState(false);

  useEffect(() => {
    if (!transition) {
      setHasLaunchedFrame(false);
      return;
    }
    setHasLaunchedFrame(false);
    let innerRaf = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        setHasLaunchedFrame(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf) window.cancelAnimationFrame(innerRaf);
    };
  }, [transition?.key]);

  if (!transition) return null;

  const {
    fromTheme,
    targetTheme,
    phase,
    isCrossFaded,
    baseSize,
    startDx,
    startDy,
    startScale,
    endDx,
    endDy,
    endScale,
  } = transition;

  const fromOpt = getThemeIdentity(fromTheme).optical;
  const toOpt = getThemeIdentity(targetTheme).optical;

  const isRisingOrAtCenter =
    phase === 'launching' || phase === 'shine' || phase === 'settle';
  const isStarMounted =
    phase === 'shine' || phase === 'settle' || phase === 'returning' || phase === 'handoff';

  // Backdrop veil visibility: fades in during launch (~580ms), fades out smoothly on return (~540ms)
  const veilVisible = hasLaunchedFrame && isRisingOrAtCenter;
  const veilTransition =
    phase === 'returning' || phase === 'handoff'
      ? 'opacity 540ms ease-out'
      : 'opacity 580ms ease-out';

  // Compute exact logo transform + easing for each stage
  let logoTransform = `translate3d(${startDx.toFixed(2)}px, ${startDy.toFixed(2)}px, 0) scale(${startScale.toFixed(4)}) rotate(0deg)`;
  let logoTransition = 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1)';

  if (phase === 'launching') {
    if (hasLaunchedFrame) {
      logoTransform = 'translate3d(0px, 0px, 0) scale(1.16) rotate(-8deg)';
    }
    logoTransition = 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1)';
  } else if (phase === 'shine') {
    logoTransform = 'translate3d(0px, 0px, 0) scale(1.24) rotate(12deg)';
    logoTransition = 'transform 940ms ease-in-out';
  } else if (phase === 'settle') {
    logoTransform = 'translate3d(0px, 0px, 0) scale(1.18) rotate(-3deg)';
    logoTransition = 'transform 280ms ease-in-out';
  } else if (phase === 'returning' || phase === 'handoff') {
    logoTransform = `translate3d(${endDx.toFixed(2)}px, ${endDy.toFixed(2)}px, 0) scale(${endScale.toFixed(4)}) rotate(0deg)`;
    logoTransition = 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1)';
  }

  const rootOpacity = phase === 'handoff' ? 0 : 1;

  return (
    <div
      key={transition.key}
      aria-hidden="true"
      className="theme-star-overlay fixed inset-0 z-[2147483647] pointer-events-none overflow-hidden flex items-center justify-center"
      style={{
        opacity: rootOpacity,
        transition: 'opacity 200ms ease-out',
      }}
    >
      {/* 1. Ambient Backdrop Veil with Gentle Blur (dual stacked opacity layers) */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          opacity: veilVisible ? 1 : 0,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          transition: veilTransition,
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: fromOpt.veilBg,
            opacity: isCrossFaded ? 0 : 1,
            transition: 'opacity 940ms ease-in-out',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: toOpt.veilBg,
            opacity: isCrossFaded ? 1 : 0,
            transition: 'opacity 940ms ease-in-out',
          }}
        />
      </div>

      {/* 2. Soft Borderless Outward Radial Mist During Theme Melt */}
      {isCrossFaded && (
        <div
          className="theme-star-mist-active fixed pointer-events-none rounded-full"
          style={{
            width: Math.max(280, baseSize * 3.1),
            height: Math.max(280, baseSize * 3.1),
          }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: fromOpt.mistBg,
              opacity: isCrossFaded ? 0.12 : 0.9,
              transition: 'opacity 940ms ease-in-out',
            }}
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: toOpt.mistBg,
              opacity: isCrossFaded ? 0.95 : 0,
              transition: 'opacity 940ms ease-in-out',
            }}
          />
        </div>
      )}

      {/* 3. Centered Animated Logo Stage (launches from anchor -> center -> returns to anchor) */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: baseSize,
          height: baseSize,
          transform: logoTransform,
          transformOrigin: 'center center',
          transition: logoTransition,
          willChange: 'transform',
        }}
      >
        {/* 3a. Outer Halo Bloom (dual stacked opacity layers) */}
        <div
          className="absolute pointer-events-none rounded-full"
          style={{
            inset: '-58%',
            opacity: veilVisible ? 1 : 0,
            transition: veilTransition,
          }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: fromOpt.haloBg,
              opacity: isCrossFaded ? 0 : 1,
              transition: 'opacity 940ms ease-in-out',
            }}
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: toOpt.haloBg,
              opacity: isCrossFaded ? 1 : 0,
              transition: 'opacity 940ms ease-in-out',
            }}
          />
        </div>

        {/* 3b. Counter-Rotating Tinted Star Corona Behind Logo */}
        {isStarMounted && (
          <div
            className="theme-star-corona-active absolute pointer-events-none flex items-center justify-center"
            style={{ inset: '-86%' }}
          >
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full overflow-visible"
              style={{
                filter: 'blur(2.4px)',
                opacity: isCrossFaded ? 0 : 0.85,
                transition: 'opacity 940ms ease-in-out',
              }}
            >
              <defs>
                <radialGradient id={`${uid}-coronaOld`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={fromOpt.coronaColor} stopOpacity="0.92" />
                  <stop offset="45%" stopColor={fromOpt.coronaSecondary} stopOpacity="0.56" />
                  <stop offset="100%" stopColor={fromOpt.coronaSecondary} stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M50 2 L53.6 44.5 L84 16 L55.5 46.4 L98 50 L55.5 53.6 L84 84 L53.6 55.5 L50 98 L46.4 55.5 L16 84 L44.5 53.6 L2 50 L44.5 46.4 L16 16 L46.4 44.5 Z"
                fill={`url(#${uid}-coronaOld)`}
              />
            </svg>
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full overflow-visible"
              style={{
                filter: 'blur(2.4px)',
                opacity: isCrossFaded ? 0.9 : 0,
                transition: 'opacity 940ms ease-in-out',
              }}
            >
              <defs>
                <radialGradient id={`${uid}-coronaNew`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={toOpt.coronaColor} stopOpacity="0.94" />
                  <stop offset="45%" stopColor={toOpt.coronaSecondary} stopOpacity="0.58" />
                  <stop offset="100%" stopColor={toOpt.coronaSecondary} stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M50 2 L53.6 44.5 L84 16 L55.5 46.4 L98 50 L55.5 53.6 L84 84 L53.6 55.5 L50 98 L46.4 55.5 L16 84 L44.5 53.6 L2 50 L44.5 46.4 L16 16 L46.4 44.5 Z"
                fill={`url(#${uid}-coronaNew)`}
              />
            </svg>
          </div>
        )}

        {/* 3c. Website's Own Existing Circular Logo with Dual-Layer Border Glow, Inner Prism Tint & Diagonal Sheen */}
        <div className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-950 shadow-xl">
          <Logo size="2xl" eager borderless className="w-full h-full rounded-full" />

          {/* Dual Stacked Inner Prism Tint Layers */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: fromOpt.prismTint,
              opacity: isRisingOrAtCenter && !isCrossFaded ? 0.85 : 0,
              mixBlendMode: 'screen',
              transition: 'opacity 940ms ease-in-out',
            }}
          />
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: toOpt.prismTint,
              opacity: isRisingOrAtCenter && isCrossFaded ? 0.85 : 0,
              mixBlendMode: 'screen',
              transition: 'opacity 940ms ease-in-out',
            }}
          />

          {/* Silky Diagonal Light Sheen Gliding Smoothly Across Logo Surface */}
          {isStarMounted && (
            <div
              className="theme-star-sheen-active absolute pointer-events-none"
              style={{
                inset: '-35%',
                background:
                  'linear-gradient(90deg, transparent 22%, rgba(255,255,255,0.14) 40%, rgba(255,255,255,0.68) 50%, rgba(255,255,255,0.14) 60%, transparent 78%)',
              }}
            />
          )}
        </div>

        {/* Dual Stacked Logo Border Glow Rings */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid ${fromOpt.borderColor}`,
            boxShadow: fromOpt.borderGlow,
            opacity: veilVisible && !isCrossFaded ? 1 : 0,
            transition: 'opacity 940ms ease-in-out',
          }}
        />
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid ${toOpt.borderColor}`,
            boxShadow: toOpt.borderGlow,
            opacity: veilVisible && isCrossFaded ? 1 : 0,
            transition: 'opacity 940ms ease-in-out',
          }}
        />

        {/* 3d. Soft Radial Light Core Glowing Outward Across Center */}
        {isStarMounted && (
          <div
            className="theme-star-core-active absolute pointer-events-none rounded-full"
            style={{
              inset: '-26%',
              background:
                'radial-gradient(circle, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.28) 32%, transparent 70%)',
              mixBlendMode: 'screen',
            }}
          />
        )}

        {/* 3e. Crisp 8-Point White Optical Star Slowly Expanding & Rotating Smoothly */}
        {isStarMounted && (
          <div
            className="theme-star-white-active absolute pointer-events-none flex items-center justify-center"
            style={{ inset: '-78%' }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
              <defs>
                <radialGradient id={`${uid}-whiteStar`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="32%" stopColor="#ffffff" stopOpacity="0.88" />
                  <stop offset="72%" stopColor="#ffffff" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* 4 Major Cardinal Needle Points + 4 Minor Diagonal Points */}
              <path
                d="M50 0 L52 46.5 L77 23 L53.5 48 L100 50 L53.5 52 L77 77 L52 53.5 L50 100 L48 53.5 L23 77 L46.5 52 L0 50 L46.5 48 L23 23 L48 46.5 Z"
                fill={`url(#${uid}-whiteStar)`}
              />
              <circle cx="50" cy="50" r="6.5" fill="#ffffff" fillOpacity="0.92" />
            </svg>
          </div>
        )}

        {/* 3f. Three Small Corner Sparkle Glints Twinkling Gently Along Logo Edges */}
        {isStarMounted && (
          <>
            <svg
              viewBox="0 0 24 24"
              className="theme-star-sparkle-a absolute pointer-events-none"
              style={{ width: 20, height: 20, top: '-4%', left: '8%' }}
            >
              <path
                d="M12 1 L13.8 10.2 L23 12 L13.8 13.8 L12 23 L10.2 13.8 L1 12 L10.2 10.2 Z"
                fill="#ffffff"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="theme-star-sparkle-b absolute pointer-events-none"
              style={{ width: 17, height: 17, top: '14%', right: '-6%' }}
            >
              <path
                d="M12 1 L13.8 10.2 L23 12 L13.8 13.8 L12 23 L10.2 13.8 L1 12 L10.2 10.2 Z"
                fill={isCrossFaded ? toOpt.sparkleColor : fromOpt.sparkleColor}
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="theme-star-sparkle-c absolute pointer-events-none"
              style={{ width: 18, height: 18, bottom: '-2%', left: '14%' }}
            >
              <path
                d="M12 1 L13.8 10.2 L23 12 L13.8 13.8 L12 23 L10.2 13.8 L1 12 L10.2 10.2 Z"
                fill="#ffffff"
              />
            </svg>
          </>
        )}
      </div>
    </div>
  );
};
