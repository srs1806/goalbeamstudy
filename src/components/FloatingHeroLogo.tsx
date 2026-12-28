import React, { useEffect, useRef } from 'react';

interface FloatingHeroLogoProps {
  children: React.ReactNode;
  className?: string;
}

interface DeviceOrientationEventWithPermission extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface DeviceOrientationConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const MAX_TILT_DEG = 9.5;
const MAX_SHIFT_PX = 7;
const HOVER_SCALE = 1.035;
const PERSPECTIVE_PX = 920;
const INNER_Z_PX = 16;
const LERP_FACTOR = 0.11;
const IDLE_BOB_AMP_PX = 3.2;
const IDLE_BOB_SPEED = 0.00145;

/**
 * Wraps the hero brand emblem with a 60fps 3D parallax tilt, subtle idle bobbing,
 * inverse ambient halo glow, and radial specular light sheen.
 *
 * All per-frame updates use direct DOM refs inside requestAnimationFrame so zero
 * React re-renders occur on pointer or gyroscope movement.
 *
 * Note: Keep the outer slot (`#hero-brand-logo-slot`) untransformed and outside
 * this wrapper's moving plane so splash screens and theme FLIP transitions can
 * measure its exact bounding box reliably.
 */
export const FloatingHeroLogo: React.FC<FloatingHeroLogoProps> = ({
  children,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const gyroPermissionRequestedRef = useRef(false);
  const gyroListenerAttachedRef = useRef(false);
  const gyroActiveRef = useRef(false);
  const gyroBaselineRef = useRef<{ beta: number; gamma: number } | null>(null);

  const attachGyroRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = Boolean(motionQuery?.matches);

    const target = {
      rx: 0,
      ry: 0,
      tx: 0,
      ty: 0,
      scale: 1,
      sheenX: 50,
      sheenY: 32,
      sheenOpacity: 0,
    };

    const current = {
      rx: 0,
      ry: 0,
      tx: 0,
      ty: 0,
      scale: 1,
      sheenX: 50,
      sheenY: 32,
      sheenOpacity: 0,
    };

    let isHovered = false;
    let isTouchDragging = false;
    let lastInteractionTime = 0;
    let touchOrigin = { x: 0, y: 0 };
    let rafId = 0;

    const markActive = () => {
      lastInteractionTime = performance.now();
    };

    const resetTargets = () => {
      target.rx = 0;
      target.ry = 0;
      target.tx = 0;
      target.ty = 0;
      target.scale = 1;
      target.sheenX = 50;
      target.sheenY = 32;
      target.sheenOpacity = 0;
    };

    const applyNeutralStyles = () => {
      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(${PERSPECTIVE_PX}px) translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg) scale(1)`;
      }
      if (faceRef.current) {
        faceRef.current.style.transform = 'translateZ(0px)';
      }
      if (haloRef.current) {
        haloRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
        haloRef.current.style.opacity = '0.32';
      }
      if (sheenRef.current) {
        sheenRef.current.style.opacity = '0';
      }
    };

    const setNormalizedInput = (nx: number, ny: number, sheenPower: number, scaleUp = false) => {
      const clampedX = Math.max(-1, Math.min(1, nx));
      const clampedY = Math.max(-1, Math.min(1, ny));

      target.ry = clampedX * MAX_TILT_DEG;
      target.rx = -clampedY * MAX_TILT_DEG;
      target.tx = clampedX * MAX_SHIFT_PX;
      target.ty = clampedY * MAX_SHIFT_PX;
      target.scale = scaleUp ? HOVER_SCALE : 1;
      target.sheenX = 50 + clampedX * 36;
      target.sheenY = 50 + clampedY * 36;
      target.sheenOpacity = sheenPower;
      markActive();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const normBase = Math.max(260, Math.min(window.innerWidth, window.innerHeight) * 0.42);

      // Soft asymptotic damping across the viewport
      const nx = Math.tanh((e.clientX - cx) / normBase);
      const ny = Math.tanh((e.clientY - cy) / normBase);

      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const intensity = Math.max(0.22, Math.min(0.68, 0.72 - dist / (normBase * 3.2)));

      setNormalizedInput(nx, ny, intensity, isHovered);
    };

    const handlePointerEnter = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      isHovered = true;
      target.scale = HOVER_SCALE;
      markActive();
    };

    const handlePointerLeave = () => {
      isHovered = false;
      target.scale = 1;
    };

    const handleDocumentPointerLeave = () => {
      isHovered = false;
      resetTargets();
    };

    const handleWindowBlur = () => {
      isHovered = false;
      isTouchDragging = false;
      gyroBaselineRef.current = null;
      resetTargets();
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (reducedMotion || isTouchDragging) return;
      if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;

      if (!gyroBaselineRef.current) {
        gyroBaselineRef.current = { beta: e.beta, gamma: e.gamma };
      }

      // Gently recalibrate baseline over time so resting hand shifts stay comfortable
      const base = gyroBaselineRef.current;
      const deltaGamma = e.gamma - base.gamma;
      const deltaBeta = e.beta - base.beta;
      base.gamma += deltaGamma * 0.012;
      base.beta += deltaBeta * 0.012;

      const nx = Math.tanh(deltaGamma / 22);
      const ny = Math.tanh(deltaBeta / 22);
      gyroActiveRef.current = true;
      setNormalizedInput(nx, ny, Math.min(0.55, Math.hypot(nx, ny) * 0.65), false);
    };

    const attachGyroListener = () => {
      if (gyroListenerAttachedRef.current || reducedMotion) return;
      if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
      window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
      gyroListenerAttachedRef.current = true;
    };
    attachGyroRef.current = attachGyroListener;

    // Attach immediately on platforms that do not require explicit permission
    const orientationCtor = (
      typeof window !== 'undefined'
        ? (window.DeviceOrientationEvent as unknown as DeviceOrientationConstructorWithPermission | undefined)
        : undefined
    );
    if (orientationCtor && typeof orientationCtor.requestPermission !== 'function') {
      attachGyroListener();
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (reducedMotion || e.touches.length === 0) return;
      isTouchDragging = true;
      touchOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      markActive();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (reducedMotion || !isTouchDragging || e.touches.length === 0) return;
      const t = e.touches[0];
      const nx = Math.tanh((t.clientX - touchOrigin.x) / 68);
      const ny = Math.tanh((t.clientY - touchOrigin.y) / 68);
      setNormalizedInput(nx, ny, 0.6, true);
    };

    const handleTouchEnd = () => {
      isTouchDragging = false;
      if (!gyroActiveRef.current) {
        resetTargets();
      } else {
        target.scale = 1;
      }
    };

    const rootEl = rootRef.current;

    const tick = (now: number) => {
      if (reducedMotion) {
        applyNeutralStyles();
        rafId = 0;
        return;
      }

      const idleElapsed = now - lastInteractionTime;
      const idleBlend = Math.max(0, Math.min(1, (idleElapsed - 250) / 900));
      const bobY = Math.sin(now * IDLE_BOB_SPEED) * IDLE_BOB_AMP_PX * idleBlend;
      const idleTiltX = Math.sin(now * IDLE_BOB_SPEED * 0.72) * 1.15 * idleBlend;
      const idleTiltY = Math.cos(now * IDLE_BOB_SPEED * 0.56) * 1.15 * idleBlend;

      current.rx += (target.rx + idleTiltX - current.rx) * LERP_FACTOR;
      current.ry += (target.ry + idleTiltY - current.ry) * LERP_FACTOR;
      current.tx += (target.tx - current.tx) * LERP_FACTOR;
      current.ty += (target.ty + bobY - current.ty) * LERP_FACTOR;
      current.scale += (target.scale - current.scale) * LERP_FACTOR;
      current.sheenX += (target.sheenX - current.sheenX) * LERP_FACTOR;
      current.sheenY += (target.sheenY - current.sheenY) * LERP_FACTOR;
      current.sheenOpacity += (target.sheenOpacity - current.sheenOpacity) * LERP_FACTOR;

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(${PERSPECTIVE_PX}px) translate3d(${current.tx.toFixed(2)}px, ${current.ty.toFixed(2)}px, 0px) rotateX(${current.rx.toFixed(2)}deg) rotateY(${current.ry.toFixed(2)}deg) scale(${current.scale.toFixed(4)})`;
      }

      if (faceRef.current) {
        faceRef.current.style.transform = `translateZ(${INNER_Z_PX}px)`;
      }

      if (haloRef.current) {
        // Ambient glow shifts inversely for natural depth separation
        const invX = -current.tx * 1.25;
        const invY = -current.ty * 1.1;
        const haloOpacity = 0.28 + Math.min(0.32, current.sheenOpacity * 0.5);
        haloRef.current.style.transform = `translate3d(${invX.toFixed(2)}px, ${invY.toFixed(2)}px, 0px) scale(${(0.98 + (current.scale - 1) * 1.8).toFixed(3)})`;
        haloRef.current.style.opacity = haloOpacity.toFixed(3);
      }

      if (sheenRef.current) {
        sheenRef.current.style.background = `radial-gradient(circle at ${current.sheenX.toFixed(1)}% ${current.sheenY.toFixed(1)}%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.14) 30%, rgba(255, 255, 255, 0) 64%)`;
        sheenRef.current.style.opacity = current.sheenOpacity.toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion || rafId) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resetTargets();
        applyNeutralStyles();
      } else {
        startLoop();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handleDocumentPointerLeave);
    window.addEventListener('blur', handleWindowBlur);
    motionQuery?.addEventListener?.('change', handleMotionChange);

    if (rootEl) {
      rootEl.addEventListener('pointerenter', handlePointerEnter);
      rootEl.addEventListener('pointerleave', handlePointerLeave);
      rootEl.addEventListener('touchstart', handleTouchStart, { passive: true });
      rootEl.addEventListener('touchmove', handleTouchMove, { passive: true });
      rootEl.addEventListener('touchend', handleTouchEnd, { passive: true });
      rootEl.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    }

    if (reducedMotion) {
      applyNeutralStyles();
    } else {
      startLoop();
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handleDocumentPointerLeave);
      window.removeEventListener('blur', handleWindowBlur);
      motionQuery?.removeEventListener?.('change', handleMotionChange);
      if (gyroListenerAttachedRef.current) {
        window.removeEventListener('deviceorientation', handleDeviceOrientation);
        gyroListenerAttachedRef.current = false;
      }
      if (rootEl) {
        rootEl.removeEventListener('pointerenter', handlePointerEnter);
        rootEl.removeEventListener('pointerleave', handlePointerLeave);
        rootEl.removeEventListener('touchstart', handleTouchStart);
        rootEl.removeEventListener('touchmove', handleTouchMove);
        rootEl.removeEventListener('touchend', handleTouchEnd);
        rootEl.removeEventListener('touchcancel', handleTouchEnd);
      }
      attachGyroRef.current = null;
    };
  }, []);

  // Seamlessly request iOS 13+ gyroscope permission on first tap on the emblem
  const handleFirstTapPermission = () => {
    if (gyroPermissionRequestedRef.current) return;
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const orientationCtor = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationConstructorWithPermission
      | DeviceOrientationEventWithPermission
      | undefined;

    if (orientationCtor && typeof orientationCtor.requestPermission === 'function') {
      gyroPermissionRequestedRef.current = true;
      orientationCtor
        .requestPermission()
        .then((res) => {
          if (res === 'granted') {
            attachGyroRef.current?.();
          }
        })
        .catch(() => {
          // Silently fall back to touch-drag tilt
        });
    }
  };

  return (
    <div
      ref={rootRef}
      onClick={handleFirstTapPermission}
      className={`relative flex items-center justify-center ${className}`}
    >
      {/* Inverse ambient glow halo */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-full blur-xl opacity-30"
        style={{
          background:
            'radial-gradient(circle, var(--accent-primary) 0%, rgba(56, 189, 248, 0.25) 45%, transparent 74%)',
          willChange: 'transform, opacity',
        }}
      />

      {/* 3D parallax stage */}
      <div
        ref={stageRef}
        className="relative w-full h-full rounded-full"
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
      >
        <div
          ref={faceRef}
          className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-950 shadow-[0_14px_30px_-10px_rgba(2,6,23,0.65)]"
          style={{
            willChange: 'transform',
          }}
        >
          {children}
          {/* Soft radial specular light sheen following pointer/tilt */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-0"
            style={{
              mixBlendMode: 'screen',
              willChange: 'opacity',
            }}
          />
        </div>
      </div>
    </div>
  );
};
