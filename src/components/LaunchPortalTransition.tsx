import React, { useEffect, useState, useRef, useId } from 'react';
import logoImg256 from '../assets/logo-256.png';
import { playSoftStartupChime } from '../utils/audio';
import { getAppAssetUrl } from '../utils/seoMetadata';

export type LaunchTransitionMode = 'welcome-launch' | 'onboarding-complete' | 'tour-complete';
export type BrandLogoTargetKind = 'hero' | 'header';

interface LaunchPortalTransitionProps {
  mode: LaunchTransitionMode;
  studentName?: string;
  targetPercentage?: number;
  firstPaperDate?: string;
  streakDays?: number;
  selectedSubjectsCount?: number;
  onBeforeMeasure?: () => void;
  onGlideStart?: (targetKind: BrandLogoTargetKind) => void;
  onComplete: (targetKind: BrandLogoTargetKind) => void;
  autoDurationMs?: number;
}

type EntranceStage = 'preloading' | 'video' | 'transforming' | 'gliding';

const ENTRANCE_SQUARE_VIDEO_URL = getAppAssetUrl('assets/goalbeam-entrance-square.mp4?v=2');

export const LaunchPortalTransition: React.FC<LaunchPortalTransitionProps> = ({
  mode,
  studentName = 'Scholar',
  targetPercentage = 95,
  onBeforeMeasure,
  onGlideStart,
  onComplete,
}) => {
  const uid = useId().replace(/:/g, '');
  const [stage, setStage] = useState<EntranceStage>('preloading');
  const [activeBeat, setActiveBeat] = useState<number>(1);
  const [isPainted, setIsPainted] = useState<boolean>(false);
  const [preloadProgress, setPreloadProgress] = useState<number>(6);
  const [preloadedVideoUrl, setPreloadedVideoUrl] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [isLogoReady, setIsLogoReady] = useState<boolean>(false);
  const [useLogoFallback, setUseLogoFallback] = useState<boolean>(false);
  const [glideTransform, setGlideTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [loadingProgress, setLoadingProgress] = useState<number>(2);
  const [statusText, setStatusText] = useState<string>('Drafting micro-code & blueprint lines');

  const emblemRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const isLogoReadyRef = useRef<boolean>(false);
  const onBeforeMeasureRef = useRef(onBeforeMeasure);
  const onGlideStartRef = useRef(onGlideStart);
  const onCompleteRef = useRef(onComplete);
  onBeforeMeasureRef.current = onBeforeMeasure;
  onGlideStartRef.current = onGlideStart;
  onCompleteRef.current = onComplete;

  const markLogoReady = () => {
    isLogoReadyRef.current = true;
    setIsLogoReady(true);
  };

  useEffect(() => {
    let active = true;
    const logoEl = logoImgRef.current;
    if (logoEl && logoEl.complete && logoEl.naturalWidth > 0) {
      if (typeof logoEl.decode === 'function') {
        logoEl.decode().catch(() => {}).finally(markLogoReady);
      } else {
        markLogoReady();
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      if (active) setIsPainted(true);
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Preload entrance video completely before switching into playback so it runs uninterrupted
  useEffect(() => {
    if (!isPainted) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    if (prefersReduced) {
      onCompleteRef.current('hero');
      return;
    }

    let cancelled = false;
    const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let progressIntervalId = 0;

    const finishPreloadFallback = () => {
      if (cancelled) return;
      setPreloadProgress(100);
      setPreloadedVideoUrl((prev) => prev || ENTRANCE_SQUARE_VIDEO_URL);
      setStage((cur) => (cur === 'preloading' ? 'video' : cur));
    };

    // Smooth visual progress floor while headers/stream arrive
    progressIntervalId = window.setInterval(() => {
      setPreloadProgress((prev) => (prev < 82 ? Math.min(82, prev + 3) : prev));
    }, 180);

    // 9s slow-network safety guard so startup never stalls indefinitely
    const maxPreloadTimerId = window.setTimeout(() => {
      abortCtrl?.abort();
      finishPreloadFallback();
    }, 9000);

    const preloadVideoStream = async () => {
      try {
        const res = await fetch(ENTRANCE_SQUARE_VIDEO_URL, {
          signal: abortCtrl?.signal,
          cache: 'force-cache',
        });
        if (!res.ok) {
          throw new Error(`Video HTTP ${res.status}`);
        }

        const totalBytes = Number(res.headers.get('content-length') || 0);
        let blob: Blob;

        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let loadedBytes = 0;

          while (true) {
            const { done, value } = await reader.read();
            if (cancelled) return;
            if (done) break;
            if (value) {
              chunks.push(value);
              loadedBytes += value.byteLength;
              if (totalBytes > 0) {
                const pct = Math.max(10, Math.min(98, Math.round((loadedBytes / totalBytes) * 100)));
                setPreloadProgress(pct);
              } else {
                setPreloadProgress((prev) => Math.min(94, prev + 4));
              }
            }
          }
          blob = new Blob(chunks as BlobPart[], {
            type: res.headers.get('content-type') || 'video/mp4',
          });
        } else {
          blob = await res.blob();
        }

        if (cancelled) return;
        window.clearInterval(progressIntervalId);
        window.clearTimeout(maxPreloadTimerId);

        if (blob.size > 0 && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const objUrl = URL.createObjectURL(blob);
          objectUrlRef.current = objUrl;
          setPreloadProgress(100);
          setPreloadedVideoUrl(objUrl);
        } else {
          finishPreloadFallback();
        }
      } catch {
        if (!cancelled) {
          window.clearInterval(progressIntervalId);
          window.clearTimeout(maxPreloadTimerId);
          finishPreloadFallback();
        }
      }
    };

    void preloadVideoStream();

    return () => {
      cancelled = true;
      window.clearInterval(progressIntervalId);
      window.clearTimeout(maxPreloadTimerId);
      abortCtrl?.abort();
    };
  }, [isPainted]);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current && typeof URL !== 'undefined') {
        try {
          URL.revokeObjectURL(objectUrlRef.current);
        } catch {}
        objectUrlRef.current = null;
      }
    };
  }, []);

  // Once the buffered <video> is decoded & ready (canplaythrough), transition smoothly into video playback
  useEffect(() => {
    if (stage !== 'preloading' || !preloadedVideoUrl) return;
    if (videoFailed) {
      setStage('video');
      return;
    }

    const v = videoRef.current;
    let active = true;

    const enterVideoStage = () => {
      if (!active) return;
      setVideoReady(true);
      setPreloadProgress(100);
      setStage('video');
    };

    if (v && v.readyState >= 3) {
      enterVideoStage();
      return () => {
        active = false;
      };
    }

    const waitCap = window.setTimeout(enterVideoStage, 1200);
    return () => {
      active = false;
      window.clearTimeout(waitCap);
    };
  }, [stage, preloadedVideoUrl, videoReady, videoFailed]);

  useEffect(() => {
    if (!isPainted || stage === 'preloading') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    if (prefersReduced) {
      onCompleteRef.current('hero');
      return;
    }

    let cancelled = false;
    let glideStarted = false;
    let finishingStarted = false;
    let rafId = 0;
    let doneTimerId = 0;
    let transformTimerId = 0;
    let fallbackTimerId = 0;
    let stallCheckTimerId = 0;
    let lastObservedVideoTime = -1;

    const TRANSFORM_HOLD_MS = 480;
    const GLIDE_DURATION_MS = 820;

    const safeChime = () => {
      try {
        playSoftStartupChime();
      } catch {
        // Ignore browser autoplay guard prior to user gesture
      }
    };

    const resolveTargetSlot = (): { el: HTMLElement | null; kind: BrandLogoTargetKind } => {
      if (typeof document === 'undefined') return { el: null, kind: 'header' };
      const heroEl = document.querySelector<HTMLElement>('[data-brand-logo-target="hero"]');
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        const fitsInViewport =
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= 16 &&
          rect.bottom <= window.innerHeight - 16;
        if (fitsInViewport) {
          return { el: heroEl, kind: 'hero' };
        }
      }
      const headerEl = document.querySelector<HTMLElement>('[data-brand-logo-target="header"]');
      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return { el: headerEl, kind: 'header' };
        }
      }
      return { el: null, kind: 'header' };
    };

    const startGlideToTarget = () => {
      if (cancelled || glideStarted) return;
      glideStarted = true;

      setLoadingProgress(100);
      setStatusText('Entering your study workspace');
      try {
        onBeforeMeasureRef.current?.();
      } catch {}

      window.requestAnimationFrame(() => {
        if (cancelled) return;
        const startEl = emblemRef.current;
        const { el: targetEl, kind: targetKind } = resolveTargetSlot();

        if (!startEl || !targetEl) {
          cancelled = true;
          safeChime();
          onCompleteRef.current(targetKind);
          return;
        }

        const startRect = startEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();

        if (startRect.width <= 0 || targetRect.width <= 0) {
          cancelled = true;
          safeChime();
          onCompleteRef.current(targetKind);
          return;
        }

        const startCx = startRect.left + startRect.width / 2;
        const startCy = startRect.top + startRect.height / 2;
        const targetCx = targetRect.left + targetRect.width / 2;
        const targetCy = targetRect.top + targetRect.height / 2;

        const dx = targetCx - startCx;
        const dy = targetCy - startCy;
        const scale = targetRect.width / startRect.width;

        safeChime();
        onGlideStartRef.current?.(targetKind);
        setStage('gliding');

        window.requestAnimationFrame(() => {
          if (cancelled) return;
          setGlideTransform(
            `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
          );
        });

        doneTimerId = window.setTimeout(() => {
          if (cancelled) return;
          cancelled = true;
          onCompleteRef.current(targetKind);
        }, GLIDE_DURATION_MS + 20);
      });
    };

    const beginFinishingSequence = () => {
      if (cancelled || finishingStarted) return;
      finishingStarted = true;
      window.clearTimeout(stallCheckTimerId);

      if (!isLogoReadyRef.current) {
        setUseLogoFallback(true);
        markLogoReady();
      }

      setStage('transforming');
      setActiveBeat(7);
      setLoadingProgress(96);
      setStatusText(`Calibrated for your ${targetPercentage}% board goal`);

      transformTimerId = window.setTimeout(() => {
        startGlideToTarget();
      }, TRANSFORM_HOLD_MS);
    };

    const startVideoPlayback = async () => {
      const v = videoRef.current;
      if (!v || cancelled) return;

      // Keep muted on initial welcome launch so every browser autoplays reliably;
      // try unmuted cleanly after interactive transitions (onboarding/tour complete) with muted fallback.
      const allowSoundAttempt = mode !== 'welcome-launch';
      v.muted = !allowSoundAttempt;
      v.currentTime = 0;

      try {
        await v.play();
      } catch {
        if (cancelled) return;
        v.muted = true;
        try {
          await v.play();
        } catch {
          if (!cancelled) {
            setVideoFailed(true);
            setActiveBeat(6);
            setLoadingProgress(86);
            fallbackTimerId = window.setTimeout(beginFinishingSequence, 1100);
          }
        }
      }
    };

    const syncTimelineFromVideo = () => {
      if (cancelled || finishingStarted) return;
      const v = videoRef.current;
      if (v && !videoFailed) {
        const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 10;
        const cur = Math.max(0, v.currentTime || 0);
        if (cur > lastObservedVideoTime) {
          lastObservedVideoTime = cur;
        }
        const ratio = Math.min(1, cur / dur);
        const pct = Math.max(2, Math.min(95, Math.round(2 + ratio * 93)));
        setLoadingProgress(pct);

        if (cur < 1.8) {
          setActiveBeat(1);
          setStatusText('Drafting micro-code & blueprint lines');
        } else if (cur < 3.4) {
          setActiveBeat(2);
          setStatusText('Sketching knowledge book & growth leaf');
        } else if (cur < 5.0) {
          setActiveBeat(3);
          setStatusText('Pulsing AI circuits & central S-bridge');
        } else if (cur < 6.7) {
          setActiveBeat(4);
          setStatusText('Activating holographic light-brush');
        } else if (cur < 8.4) {
          setActiveBeat(5);
          setStatusText('Painting metallic gold & electric cyan');
        } else {
          setActiveBeat(6);
          setStatusText('Polishing final GOALBEAM emblem');
        }

        if (v.ended || cur >= dur - 0.14) {
          beginFinishingSequence();
          return;
        }
      }

      rafId = window.requestAnimationFrame(syncTimelineFromVideo);
    };

    // Guard against sluggish video decoding so the app never stalls indefinitely
    stallCheckTimerId = window.setTimeout(() => {
      if (cancelled || finishingStarted) return;
      const v = videoRef.current;
      if (!v || v.currentTime < 0.2) {
        setVideoFailed(true);
        setActiveBeat(6);
        setLoadingProgress(86);
        fallbackTimerId = window.setTimeout(beginFinishingSequence, 1000);
      }
    }, 3800);

    // Hard 11.2s safety ceiling
    const maxCeilingTimer = window.setTimeout(() => {
      beginFinishingSequence();
    }, 11200);

    void startVideoPlayback();
    rafId = window.requestAnimationFrame(syncTimelineFromVideo);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimerId);
      window.clearTimeout(transformTimerId);
      window.clearTimeout(fallbackTimerId);
      window.clearTimeout(stallCheckTimerId);
      window.clearTimeout(maxCeilingTimer);
    };
  }, [isPainted, stage === 'preloading', mode, targetPercentage, videoFailed]);

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {}).finally(markLogoReady);
    } else {
      markLogoReady();
    }
  };

  const handleImgError = () => {
    setUseLogoFallback(true);
    markLogoReady();
  };

  const isPreloading = stage === 'preloading';
  const isTransforming = stage === 'transforming';
  const isGliding = stage === 'gliding';
  const showSettledLogo = isTransforming || isGliding || videoFailed;

  const formattedStudentName = studentName.trim() || 'Scholar';
  const subtitleCopy =
    mode === 'onboarding-complete'
      ? `Personalized Workspace Ready for ${formattedStudentName}`
      : mode === 'tour-complete'
      ? `Guided Tour Complete · Keep Shining, ${formattedStudentName}`
      : 'CBSE Class 10 · Course & Board Exam Mastery';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="GOALBEAM Welcome Entrance"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden pointer-events-none"
    >
      {/* Theme-Matched Full-Screen Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundColor: 'var(--bg-main)',
          opacity: isGliding ? 0 : 1,
          transition: 'opacity 660ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 54vmax at 50% 42%, var(--accent-glow) 0%, transparent 64%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 36vmax at 62% 54%, rgba(251, 191, 36, 0.08) 0%, transparent 62%)',
          }}
        />
      </div>

      {/* Pre-Video Loading Screen: Strictly Bold Text + Clean Linear Bar (Zero Circles / Geometric Line Shapes) */}
      {isPreloading && (
        <div className="relative z-20 w-full max-w-sm px-4 flex flex-col items-center justify-center text-center space-y-4">
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-none">
            <span className="brand-wordmark">GOALBEAM</span>
          </div>

          <h2
            className="text-lg sm:text-xl font-extrabold tracking-tight leading-snug"
            style={{ color: 'var(--text-primary)' }}
          >
            Website is starting, please wait...
          </h2>

          <p
            className="text-xs sm:text-sm font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Preparing entrance experience for smooth playback
          </p>

          <div className="w-full max-w-[280px] sm:max-w-[320px] space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span style={{ color: 'var(--text-secondary)' }}>Buffering Entrance</span>
              <span
                className="font-mono font-extrabold tabular-nums"
                style={{ color: 'var(--accent-primary)' }}
              >
                {preloadProgress}%
              </span>
            </div>

            <div
              className="w-full h-2 rounded-sm overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${preloadProgress}%`,
                  background: 'linear-gradient(90deg, var(--accent-primary), #38bdf8, #fbbf24)',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Hidden while buffering so browser decodes video stream immediately without flicker */}
      {preloadedVideoUrl && !videoFailed && isPreloading && (
        <video
          ref={videoRef}
          src={preloadedVideoUrl}
          playsInline
          muted
          preload="auto"
          onCanPlayThrough={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className="sr-only"
          aria-hidden="true"
        />
      )}

      {/* Centered 1:1 Square Animated Logo Stage (Revealed once video is ready) */}
      {!isPreloading && (
        <div className="relative z-10 w-full max-w-md flex flex-col items-center justify-center text-center overflow-visible">
          <div
            ref={emblemRef}
            className="relative flex items-center justify-center overflow-visible"
            style={{
              width: 'clamp(12rem, 42vmin, 18.5rem)',
              height: 'clamp(12rem, 42vmin, 18.5rem)',
              borderRadius: isGliding ? '9999px' : '1.5rem',
              transform: glideTransform,
              transformOrigin: 'center center',
              transition: isGliding
                ? 'transform 820ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 520ms ease-out'
                : 'border-radius 400ms ease-out',
              willChange: 'transform',
            }}
          >
            {/* Subtle Architectural Corner Frame While Square Animation Plays */}
            <div
              aria-hidden="true"
              className="absolute -inset-2 pointer-events-none"
              style={{
                borderRadius: isGliding ? '9999px' : '1.75rem',
                border: '1px solid rgba(56, 189, 248, 0.24)',
                opacity: isGliding ? 0 : 1,
                transition: 'opacity 320ms ease-out',
              }}
            />

            {isTransforming && (
              <div
                aria-hidden="true"
                className="absolute -inset-1.5 rounded-3xl pointer-events-none logo-fusion-ring"
                style={{
                  border: '1.5px solid rgba(56, 189, 248, 0.78)',
                  boxShadow: '0 0 24px rgba(56, 189, 248, 0.45)',
                }}
              />
            )}

            {/* Square Obsidian Frame Matching Cropped 1:1 Video */}
            <div
              className="keep-dark-surface relative w-full h-full aspect-square overflow-hidden"
              style={{
                backgroundColor: '#050811',
                borderRadius: isGliding ? '9999px' : '1.5rem',
                border: isGliding
                  ? '1px solid rgba(56, 189, 248, 0.25)'
                  : isTransforming
                  ? '2px solid rgba(103, 232, 249, 0.85)'
                  : '1.5px solid rgba(56, 189, 248, 0.42)',
                boxShadow: isGliding
                  ? '0 0 12px rgba(6, 182, 212, 0.16)'
                  : isTransforming
                  ? '0 0 42px rgba(56, 189, 248, 0.46), 0 0 24px rgba(251, 191, 36, 0.28)'
                  : '0 22px 52px rgba(2, 6, 23, 0.68), 0 0 30px rgba(56, 189, 248, 0.16)',
                transition:
                  'box-shadow 480ms ease-out, border-color 480ms ease-out, border-radius 520ms ease-out',
              }}
            >
              {/* 1:1 Cropped 10-Second Square AI Reveal Video */}
              {!videoFailed && (
                <video
                  ref={videoRef}
                  src={preloadedVideoUrl || ENTRANCE_SQUARE_VIDEO_URL}
                  playsInline
                  autoPlay
                  muted
                  preload="auto"
                  onCanPlay={() => setVideoReady(true)}
                  onError={() => setVideoFailed(true)}
                  className="relative z-10 w-full h-full object-cover object-center block pointer-events-none select-none"
                  style={{
                    opacity: showSettledLogo ? 0 : videoReady ? 1 : 0.92,
                    transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              )}

              {/* Official Logo Lock Layer (Seamless Crossfade at End / Fallback) */}
              {!useLogoFallback ? (
                <img
                  ref={logoImgRef}
                  src={logoImg256}
                  alt="GOALBEAM Official Emblem"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  onLoad={handleImgLoad}
                  onError={handleImgError}
                  className="absolute inset-0 z-20 w-full h-full object-contain block pointer-events-none select-none"
                  style={{
                    opacity: showSettledLogo && isLogoReady ? 1 : 0,
                    transform: showSettledLogo && isLogoReady ? 'scale(1)' : 'scale(0.96)',
                    transition:
                      'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1), transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              ) : (
                <svg
                  viewBox="0 0 256 256"
                  fill="none"
                  aria-label="GOALBEAM Official Emblem"
                  className="absolute inset-0 z-20 w-full h-full block pointer-events-none select-none"
                  style={{
                    opacity: showSettledLogo ? 1 : 0,
                    transition: 'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <defs>
                    <linearGradient id={`${uid}-fbCyan`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                    <linearGradient id={`${uid}-fbGold`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fde047" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  <rect width="256" height="256" fill="#050811" />
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 44 70 L 44 174 C 72 178 97 188 122 206" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                    <path d="M 55 80 L 55 48 C 82 51 104 63 119 80 M 56 84 L 56 162 C 80 169 104 181 124 202" stroke={`url(#${uid}-fbGold)`} strokeWidth="6.4" />
                    <path d="M 108 108 C 122 84 158 56 216 48 C 216 112 198 162 162 188 C 146 198 134 205 126 211" stroke={`url(#${uid}-fbCyan)`} strokeWidth="6.2" />
                    <path d="M 144 134 L 210 53 M 177 94 L 177 73 M 166 106 L 183 106" stroke="#38bdf8" strokeWidth="3.8" />
                    <path d="M 146 104 C 132 90 105 94 104 114 C 103 132 149 138 149 156 C 149 172 122 176 108 162" stroke={`url(#${uid}-fbGold)`} strokeWidth="6.4" />
                    <path d="M 140 106 C 126 98 115 104 115 116 C 115 123 122 127 128 131" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                    <path d="M 131 138 C 138 143 141 151 138 159 C 133 168 118 168 111 159" stroke={`url(#${uid}-fbCyan)`} strokeWidth="4.2" />
                  </g>
                </svg>
              )}
            </div>
          </div>

          {/* Clean Title, 7-Beat Architectural Progress Ticks & Tabular Counter */}
          <div
            className="mt-7 sm:mt-8 w-full max-w-[290px] sm:max-w-[350px] space-y-2.5"
            style={{
              opacity: isGliding ? 0 : isPainted ? 1 : 0,
              transform: isGliding
                ? 'translate3d(0, 10px, 0)'
                : isPainted
                ? 'translate3d(0, 0, 0)'
                : 'translate3d(0, 14px, 0)',
              transition: isGliding
                ? 'opacity 340ms ease-out, transform 340ms ease-out'
                : 'opacity 640ms cubic-bezier(0.16, 1, 0.3, 1) 120ms, transform 680ms cubic-bezier(0.16, 1, 0.3, 1) 120ms',
            }}
          >
            <div className="flex items-center justify-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight leading-none">
              <span className="brand-wordmark">GOALBEAM</span>
            </div>

            <p
              className="text-xs sm:text-[13px] font-semibold tracking-wide [text-wrap:balance]"
              style={{ color: 'var(--text-primary)', opacity: 0.9 }}
            >
              {subtitleCopy}
            </p>

            <div className="grid grid-cols-7 gap-1.5 pt-1" aria-hidden="true">
              {[1, 2, 3, 4, 5, 6, 7].map((beat) => {
                const isLit = beat <= activeBeat;
                return (
                  <span
                    key={beat}
                    className="h-[2.5px] rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: isLit ? 'var(--accent-primary)' : 'var(--border-color)',
                      opacity: isLit ? 1 : 0.45,
                    }}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-0.5 text-[11px] sm:text-xs">
              <span className="font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                {statusText}
              </span>
              <span
                className="font-mono font-bold tabular-nums shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              >
                {loadingProgress}%
              </span>
            </div>

            <div
              className="w-full h-1.5 rounded-full overflow-hidden mx-auto"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                className="relative h-full rounded-full overflow-hidden transition-all duration-200"
                style={{
                  width: `${loadingProgress}%`,
                  background: 'linear-gradient(90deg, var(--accent-primary), #38bdf8, #fbbf24)',
                  boxShadow: '0 0 12px var(--accent-glow)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1/2 portal-bar-shimmer"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
