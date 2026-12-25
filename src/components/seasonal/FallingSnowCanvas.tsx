import React, { useEffect, useRef } from 'react';

export const SNOWFALL_START_MS = Date.parse('2026-12-24T00:00:00Z');
export const SNOWFALL_END_MS = Date.parse('2027-01-13T00:00:00Z');

export function isFallingSnowActive(now: number = Date.now()): boolean {
  return now >= SNOWFALL_START_MS && now < SNOWFALL_END_MS;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftSpeed: number;
  phase: number;
  opacity: number;
  isStar: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function createFlake(width: number, height: number, initial: boolean): Snowflake {
  const isMobile = width < 640;
  const maxFallY = height * 0.5;
  const radius = 1.2 + Math.random() * (isMobile ? 2.6 : 3.2);
  return {
    x: Math.random() * width,
    y: initial ? Math.random() * maxFallY : -12 - Math.random() * 24,
    radius,
    speedY: 18 + radius * 11 + Math.random() * 14,
    driftAmplitude: 8 + Math.random() * 20,
    driftSpeed: 0.45 + Math.random() * 0.75,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.35 + Math.random() * 0.55,
    isStar: radius > 3.1 && Math.random() > 0.58,
  };
}

/**
 * Full-viewport, non-blocking HTML5 <canvas> falling snowflakes overlay.
 * Snowflakes drift across the top half of the screen and fade out smoothly via smoothstep easing.
 */
const FallingSnowCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let isDisposed = false;

    const configureCanvas = (reseed: boolean) => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 40 : 68;
      if (reseed || flakes.length !== targetCount) {
        flakes = Array.from({ length: targetCount }, () => createFlake(width, height, true));
      } else {
        const maxFallY = height * 0.5;
        for (let i = 0; i < flakes.length; i++) {
          if (flakes[i].x > width) flakes[i].x = Math.random() * width;
          if (flakes[i].y > maxFallY) flakes[i].y = Math.random() * maxFallY;
        }
      }
    };

    configureCanvas(true);

    const handleResize = () => {
      configureCanvas(false);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    const drawStarFlake = (
      x: number,
      y: number,
      starRadius: number,
      rotation: number,
      isLight: boolean,
      effectiveOpacity: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.strokeStyle = isLight ? '#38bdf8' : '#e0f2fe';
      ctx.globalAlpha = isLight ? effectiveOpacity * 0.62 : effectiveOpacity * 0.78;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI) / 3;
        const cos = Math.cos(angle) * starRadius;
        const sin = Math.sin(angle) * starRadius;
        ctx.moveTo(-cos, -sin);
        ctx.lineTo(cos, sin);
      }
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now: number) => {
      if (isDisposed) return;

      if (!isFallingSnowActive()) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const isLight = document.documentElement.classList.contains('theme-light');
      const maxFallY = height * 0.5;
      const fadeStartY = maxFallY * 0.28;
      const fadeSpan = Math.max(1, maxFallY - fadeStartY);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];
        flake.y += flake.speedY * dt;
        flake.phase += flake.driftSpeed * dt;

        if (flake.y >= maxFallY) {
          flake.y = -12 - Math.random() * 24;
          flake.x = Math.random() * width;
          continue;
        }

        const t = clamp((flake.y - fadeStartY) / fadeSpan, 0, 1);
        const fadeFactor = 1 - t * t * (3 - 2 * t);
        const effectiveOpacity = flake.opacity * fadeFactor;

        if (effectiveOpacity <= 0.004) continue;

        const drawX = flake.x + Math.sin(flake.phase) * flake.driftAmplitude;

        if (flake.isStar) {
          drawStarFlake(
            drawX,
            flake.y,
            flake.radius * 1.45,
            flake.phase * 0.22,
            isLight,
            effectiveOpacity
          );
        } else {
          ctx.globalAlpha = 1;
          if (flake.radius > 2.4) {
            ctx.beginPath();
            ctx.arc(drawX, flake.y, flake.radius * 1.7, 0, Math.PI * 2);
            ctx.fillStyle = isLight
              ? `rgba(56, 189, 248, ${effectiveOpacity * 0.12})`
              : `rgba(224, 242, 254, ${effectiveOpacity * 0.16})`;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(125, 211, 252, ${effectiveOpacity * 0.72})`
            : `rgba(240, 249, 255, ${effectiveOpacity})`;
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      ctx.clearRect(0, 0, width, height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35]"
    />
  );
};

export default FallingSnowCanvas;
