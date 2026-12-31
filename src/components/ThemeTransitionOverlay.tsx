import React, { useEffect, useRef } from 'react';
import { ThemeMode } from '../types/tracker';

export interface ActiveModeTransition {
  key: number;
  fromTheme: ThemeMode;
  targetTheme: ThemeMode;
  durationMs: number;
}

interface ThemeTransitionOverlayProps {
  transition: ActiveModeTransition | null;
}

interface RainParticle {
  x: number;
  y: number;
  speedY: number;
  driftX: number;
  size: number;
  streakLen: number;
  alpha: number;
  isStreak: boolean;
  delay: number;
  phase: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const ThemeTransitionOverlay: React.FC<ThemeTransitionOverlayProps> = ({ transition }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!transition) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const totalMs = Math.max(4000, Math.min(5000, transition.durationMs || 4500));
    const fromLight = transition.fromTheme === 'light';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Dense yet silky 60fps field of white falling rain streaks + luminous droplet motes
    const areaFactor = Math.min(1.45, Math.max(0.7, (width * height) / (1280 * 720)));
    const count = Math.round(170 * areaFactor);
    const particles: RainParticle[] = [];

    for (let i = 0; i < count; i++) {
      const isStreak = Math.random() < 0.52;
      const depth = Math.random();
      particles.push({
        x: Math.random() * width,
        y: -Math.random() * height * 0.65 - 20,
        speedY: (isStreak ? 340 : 190) + depth * (isStreak ? 420 : 250),
        driftX: (Math.random() - 0.5) * 18,
        size: isStreak ? 1.1 + depth * 1.45 : 1.4 + depth * 3.1,
        streakLen: isStreak ? 16 + depth * 38 : 0,
        alpha: 0.42 + depth * 0.56,
        isStreak,
        delay: Math.random() * 0.42, // Staggered arrival from top over opening wave
        phase: Math.random() * Math.PI * 2,
      });
    }

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;
    let active = true;

    const render = (now: number) => {
      if (!active) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / totalMs);

      ctx.clearRect(0, 0, width, height);

      // Cover phase (0.00 -> 0.48): white particle rain & soft veil descend from top to cover full page
      // Hold peak  (0.48 -> 0.56): full screen covered while mode switches smoothly underneath
      // Clear phase(0.56 -> 1.00): curtain & particles soften downward to reveal the new mode
      let coverBottomY = height;
      let veilAlpha = 0;
      let globalFade = 1;

      if (p < 0.48) {
        const coverP = easeInOutCubic(p / 0.48);
        coverBottomY = coverP * (height + 140);
        veilAlpha = Math.min(0.86, coverP * 0.94);
      } else if (p < 0.56) {
        coverBottomY = height + 140;
        veilAlpha = 0.86;
      } else {
        const outP = easeInOutCubic((p - 0.56) / 0.44);
        coverBottomY = height + 140;
        veilAlpha = 0.86 * (1 - outP);
        globalFade = Math.max(0, 1 - outP * 1.05);
      }

      // Descending luminous white veil gradient sweeping from top to cover the whole website
      if (veilAlpha > 0.005) {
        const grad = ctx.createLinearGradient(0, 0, 0, Math.max(60, coverBottomY));
        const baseTop = fromLight && p < 0.52 ? 'rgba(241, 248, 255,' : 'rgba(255, 255, 255,';
        const baseMid = fromLight && p < 0.52 ? 'rgba(226, 238, 250,' : 'rgba(244, 249, 255,';

        if (p < 0.56) {
          grad.addColorStop(0, `${baseTop} ${(veilAlpha * 0.98).toFixed(3)})`);
          grad.addColorStop(0.58, `${baseMid} ${(veilAlpha * 0.86).toFixed(3)})`);
          grad.addColorStop(0.84, `rgba(255, 255, 255, ${(veilAlpha * 0.46).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          // On reveal, clear gently from the top downward like passing rain
          const clearTop = easeInOutCubic((p - 0.56) / 0.44);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(veilAlpha * (1 - clearTop * 0.72)).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(248, 252, 255, ${(veilAlpha * 0.92).toFixed(3)})`);
          grad.addColorStop(1, `rgba(255, 255, 255, ${(veilAlpha * 0.4).toFixed(3)})`);
        }

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, Math.min(height, coverBottomY));
      }

      // Draw crisp white rain streaks and glowing circular particles
      const showShadow = fromLight && p < 0.54;
      ctx.save();
      ctx.lineCap = 'round';
      if (showShadow) {
        ctx.shadowColor = 'rgba(148, 184, 224, 0.55)';
        ctx.shadowBlur = 7;
      } else {
        ctx.shadowColor = 'rgba(255, 255, 255, 0.75)';
        ctx.shadowBlur = 6;
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (p < pt.delay) continue;

        pt.y += pt.speedY * dt;
        pt.x += (pt.driftX + Math.sin(elapsed * 0.002 + pt.phase) * 14) * dt;

        // Respawn at top while still actively raining (stops spawning near final dissolve)
        if (pt.y - pt.streakLen > height + 30) {
          if (p < 0.72) {
            pt.y = -Math.random() * 80 - pt.streakLen;
            pt.x = Math.random() * width;
          } else {
            continue;
          }
        }
        if (pt.x < -20) pt.x = width + 20;
        if (pt.x > width + 20) pt.x = -20;

        // Subtle fade-in near top edge and smooth fade-out at end
        const edgeIn = Math.min(1, Math.max(0, (pt.y + 40) / 80));
        const alpha = pt.alpha * edgeIn * globalFade;
        if (alpha <= 0.01) continue;

        if (pt.isStreak) {
          const streakGrad = ctx.createLinearGradient(
            pt.x,
            pt.y - pt.streakLen,
            pt.x,
            pt.y
          );
          streakGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          streakGrad.addColorStop(0.55, `rgba(255, 255, 255, ${(alpha * 0.65).toFixed(3)})`);
          streakGrad.addColorStop(1, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = pt.size;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - pt.streakLen);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      if (p < 1 && active) {
        rafId = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [transition?.key, transition?.fromTheme, transition?.targetTheme, transition?.durationMs]);

  if (!transition) return null;

  return (
    <canvas
      key={transition.key}
      ref={canvasRef}
      aria-hidden="true"
      className="theme-rain-overlay fixed inset-0 z-[2147483647] pointer-events-none block"
    />
  );
};
