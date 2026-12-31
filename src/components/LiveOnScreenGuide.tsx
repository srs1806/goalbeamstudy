import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Pause,
  Play,
  SkipForward,
  Languages,
  Minus,
  X,
  Maximize2,
  MapPin,
} from 'lucide-react';
import { ActiveScreen, ThemeMode } from '../types/tracker';
import {
  GuideVoiceLanguage,
  WebAudioPlaybackHandle,
  warmUpGuideAudioElement,
  fetchGuideSpeechBlob,
  getSyncCachedGuideSpeech,
  readWavBlobDurationMs,
  decodeGuideWavBlob,
  playDecodedGuideAudio,
} from '../utils/guideTtsClient';
import { preloadScreenChunk } from '../utils/pagePreloader';
import {
  WEBSITE_GUIDE_STEPS,
  resolveGuideViewerName,
  preloadGuideAudioDuringEntrance,
  prioritizeGuideLanguageAudio,
  GuideDemoActions,
} from '../data/websiteGuideSteps';

export const GUIDE_SESSION_STORAGE_KEY = 'goalbeam_guide_session_v1';

interface PersistedGuideSession {
  active: boolean;
  phase: 'language' | 'running' | 'finale';
  language: GuideVoiceLanguage | null;
  stepIndex: number;
  minimized: boolean;
  muted: boolean;
}

type VoiceEngineStatus =
  | 'idle'
  | 'speaking'
  | 'paused'
  | 'muted'
  | 'visual-live'
  | 'autoplay-blocked';

interface LiveOnScreenGuideProps {
  isOpen: boolean;
  currentScreen: ActiveScreen;
  profile?: { id?: string; name?: string; username?: string } | null;
  onNavigateScreen: (screen: ActiveScreen) => void;
  onExpandExtras: (expanded: boolean) => void;
  onPreviewTheme: (theme: ThemeMode) => void;
  onRestoreTheme: () => void;
  onClose: () => void;
}

function readGuideSession(): PersistedGuideSession | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(GUIDE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedGuideSession;
    if (!parsed || !parsed.active) return null;
    return {
      active: true,
      phase:
        parsed.phase === 'running' || parsed.phase === 'finale' || parsed.phase === 'language'
          ? parsed.phase
          : 'language',
      language:
        parsed.language === 'hi' || parsed.language === 'hinglish' || parsed.language === 'en'
          ? parsed.language
          : null,
      stepIndex:
        typeof parsed.stepIndex === 'number' && parsed.stepIndex >= 0
          ? Math.min(WEBSITE_GUIDE_STEPS.length - 1, Math.floor(parsed.stepIndex))
          : 0,
      minimized: Boolean(parsed.minimized),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return null;
  }
}

function writeGuideSession(state: PersistedGuideSession | null): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (!state || !state.active) {
      sessionStorage.removeItem(GUIDE_SESSION_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(GUIDE_SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function hasActiveGuideSession(): boolean {
  return Boolean(readGuideSession()?.active);
}

const UI_COPY: Record<
  GuideVoiceLanguage,
  {
    headerTitle: string;
    stepBadge: (cur: number, total: number) => string;
    statusSpeaking: string;
    statusFinaleDone: string;
    statusPaused: string;
    statusMuted: string;
    statusVisualLive: string;
    statusTapAudio: string;
    playAiVoiceBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    nextBtn: string;
    languageBtn: string;
    replayBtn: string;
    closeBtn: string;
    resumePillLabel: string;
  }
> = {
  en: {
    headerTitle: 'Website Guide',
    stepBadge: (cur, total) => `Step ${cur} of ${total}`,
    statusSpeaking: 'Live Tour · In Sync',
    statusFinaleDone: 'Tour Complete · Ready to Study',
    statusPaused: 'Paused',
    statusMuted: 'Muted · Live Highlights Active',
    statusVisualLive: 'Live Tour · In Sync',
    statusTapAudio: 'Tap to play voice',
    playAiVoiceBtn: 'Play Voice',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    nextBtn: 'Next',
    languageBtn: 'Language',
    replayBtn: 'Replay',
    closeBtn: 'Close',
    resumePillLabel: 'Resume Guide',
  },
  hi: {
    headerTitle: 'वेबसाइट गाइड',
    stepBadge: (cur, total) => `चरण ${cur} / ${total}`,
    statusSpeaking: 'लाइव टूर · एक साथ',
    statusFinaleDone: 'टूर पूरा हुआ · पढ़ाई शुरू करें',
    statusPaused: 'रुका हुआ है',
    statusMuted: 'म्यूट · लाइव हाइलाइट सक्रिय',
    statusVisualLive: 'लाइव टूर · एक साथ',
    statusTapAudio: 'आवाज़ चलाने के लिए टैप करें',
    playAiVoiceBtn: 'आवाज़ चलाएं',
    pauseBtn: 'रोकें',
    resumeBtn: 'जारी रखें',
    nextBtn: 'अगला',
    languageBtn: 'भाषा',
    replayBtn: 'दोबारा सुनें',
    closeBtn: 'बंद करें',
    resumePillLabel: 'गाइड खोलें',
  },
  hinglish: {
    headerTitle: 'Website Guide',
    stepBadge: (cur, total) => `Step ${cur} / ${total}`,
    statusSpeaking: 'Live Tour · In Sync',
    statusFinaleDone: 'Tour Complete · Ready to Study',
    statusPaused: 'Paused',
    statusMuted: 'Muted · Live Highlights Active',
    statusVisualLive: 'Live Tour · In Sync',
    statusTapAudio: 'Tap to play voice',
    playAiVoiceBtn: 'Play Voice',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    nextBtn: 'Next',
    languageBtn: 'Language',
    replayBtn: 'Replay',
    closeBtn: 'Close',
    resumePillLabel: 'Resume Guide',
  },
};

export const LiveOnScreenGuide: React.FC<LiveOnScreenGuideProps> = ({
  isOpen,
  currentScreen,
  profile,
  onNavigateScreen,
  onExpandExtras,
  onPreviewTheme,
  onRestoreTheme,
  onClose,
}) => {
  const initialSession = useMemo(() => readGuideSession(), []);

  const [phase, setPhase] = useState<'language' | 'running' | 'finale'>(() =>
    initialSession?.language ? initialSession.phase : 'language'
  );
  const [language, setLanguage] = useState<GuideVoiceLanguage | null>(() =>
    initialSession?.language ?? null
  );
  const [stepIndex, setStepIndex] = useState<number>(() => initialSession?.stepIndex ?? 0);
  const [minimized, setMinimized] = useState<boolean>(() => initialSession?.minimized ?? false);
  const [isMuted, setIsMuted] = useState<boolean>(() => initialSession?.muted ?? false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceEngineStatus>('idle');
  const [audioProgressPct, setAudioProgressPct] = useState<number>(0);
  const [isFunctionPresented, setIsFunctionPresented] = useState<boolean>(false);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  const [spotRect, setSpotRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    inStickyHeader: boolean;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const webAudioHandleRef = useRef<WebAudioPlaybackHandle | null>(null);
  const fallbackSpeechCancelRef = useRef<(() => void) | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const demoFiredRef = useRef<Set<string>>(new Set());
  const progressPollTimerRef = useRef<number | null>(null);
  const playbackClockRef = useRef<{ startedAt: number; durationMs: number; pausedElapsedMs: number } | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const prefetchTimerRef = useRef<number | null>(null);
  const runGenerationIdRef = useRef<number>(0);

  const audioFinishedRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(isMuted);
  const isPausedRef = useRef<boolean>(isPaused);
  const prevIsOpenRef = useRef<boolean>(false);
  const stepRevealedForRunRef = useRef<number>(-1);
  const advancedForRunRef = useRef<number>(-1);
  const currentScreenRef = useRef<ActiveScreen>(currentScreen);

  const viewerName = useMemo(() => resolveGuideViewerName(profile), [profile]);
  const totalSteps = WEBSITE_GUIDE_STEPS.length;
  const activeStep = WEBSITE_GUIDE_STEPS[stepIndex] || WEBSITE_GUIDE_STEPS[0];
  const copy = UI_COPY[language || 'en'];

  const onNavigateScreenRef = useRef(onNavigateScreen);
  const onExpandExtrasRef = useRef(onExpandExtras);
  const onPreviewThemeRef = useRef(onPreviewTheme);
  const onRestoreThemeRef = useRef(onRestoreTheme);
  const onCloseRef = useRef(onClose);
  const viewerNameRef = useRef(viewerName);
  const stepIndexRef = useRef(stepIndex);

  useEffect(() => {
    currentScreenRef.current = currentScreen;
  }, [currentScreen]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    onNavigateScreenRef.current = onNavigateScreen;
  }, [onNavigateScreen]);

  useEffect(() => {
    onExpandExtrasRef.current = onExpandExtras;
  }, [onExpandExtras]);

  useEffect(() => {
    onPreviewThemeRef.current = onPreviewTheme;
  }, [onPreviewTheme]);

  useEffect(() => {
    onRestoreThemeRef.current = onRestoreTheme;
  }, [onRestoreTheme]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    viewerNameRef.current = viewerName;
  }, [viewerName]);

  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);

  const demoActions: GuideDemoActions = useMemo(
    () => ({
      setExtrasExpanded: (expanded: boolean) => onExpandExtrasRef.current(expanded),
      previewTheme: (theme: ThemeMode) => onPreviewThemeRef.current(theme),
      restoreTheme: () => onRestoreThemeRef.current(),
    }),
    []
  );

  // Persistent fallback HTMLAudioElement (never mutated during WebAudio warm-up)
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const el = new Audio();
    el.preload = 'auto';
    audioRef.current = el;
    return () => {
      try {
        el.pause();
        el.src = '';
      } catch {}
      audioRef.current = null;
    };
  }, []);

  const stopProgressPolling = useCallback(() => {
    if (progressPollTimerRef.current !== null) {
      window.clearInterval(progressPollTimerRef.current);
      progressPollTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    stopProgressPolling();
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (prefetchTimerRef.current) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
  }, [stopProgressPolling]);

  const stopDemoAndRestore = useCallback(() => {
    stopProgressPolling();
    demoFiredRef.current.clear();
    playbackClockRef.current = null;
    onExpandExtrasRef.current(false);
    onRestoreThemeRef.current();
  }, [stopProgressPolling]);

  const stopAllAudio = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (webAudioHandleRef.current) {
      webAudioHandleRef.current.stop();
      webAudioHandleRef.current = null;
    }
    if (fallbackSpeechCancelRef.current) {
      try {
        fallbackSpeechCancelRef.current();
      } catch {}
      fallbackSpeechCancelRef.current = null;
    }
    const el = audioRef.current;
    if (el) {
      try {
        el.onloadedmetadata = null;
        el.onplaying = null;
        el.ontimeupdate = null;
        el.onended = null;
        el.onerror = null;
        el.pause();
      } catch {}
    }
    setAudioProgressPct(0);
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  // Initialize or clean up ONLY on actual isOpen transitions
  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (!isOpen) {
      if (wasOpen) {
        runGenerationIdRef.current += 1;
        clearAllTimers();
        stopAllAudio();
        stopDemoAndRestore();
        setIsFunctionPresented(false);
        setSpotRect(null);
        setVoiceStatus('idle');
        setAudioProgressPct(0);
        writeGuideSession(null);
      }
      return;
    }

    if (!wasOpen) {
      const saved = readGuideSession();
      if (saved && saved.language) {
        setLanguage(saved.language);
        setPhase(saved.phase);
        setStepIndex(saved.stepIndex);
        setMinimized(saved.minimized);
        setIsMuted(saved.muted);
      } else {
        setPhase('language');
        setLanguage(null);
        setStepIndex(0);
        setMinimized(false);
        setIsPaused(false);
        setIsFunctionPresented(false);
        setSpotRect(null);
        // Ensure Step 0 for all 3 languages + screen chunks are warmed right as picker opens
        preloadGuideAudioDuringEntrance('en', viewerNameRef.current);
        WEBSITE_GUIDE_STEPS.forEach((s) => {
          void preloadScreenChunk(s.screen);
        });
      }
    }
  }, [isOpen, clearAllTimers, stopAllAudio, stopDemoAndRestore]);

  useEffect(() => {
    return () => {
      runGenerationIdRef.current += 1;
      clearAllTimers();
      stopAllAudio();
      demoFiredRef.current.clear();
      playbackClockRef.current = null;
    };
  }, [clearAllTimers, stopAllAudio]);

  // Persist session state across navigations & page refreshes
  useEffect(() => {
    if (!isOpen) return;
    writeGuideSession({
      active: true,
      phase,
      language,
      stepIndex,
      minimized,
      muted: isMuted,
    });
  }, [isOpen, phase, language, stepIndex, minimized, isMuted]);

  const computeAndSetSpotRect = useCallback(() => {
    if (!isOpen || phase === 'language' || !isFunctionPresented) {
      setSpotRect(null);
      return;
    }

    const el = document.querySelector(activeStep.targetSelector) as HTMLElement | null;
    if (!el) {
      setSpotRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) {
      setSpotRect(null);
      return;
    }

    const headerEl = document.querySelector('header') as HTMLElement | null;
    const bottomNavEl = document.querySelector(
      'nav[aria-label="Primary Mobile Navigation"]'
    ) as HTMLElement | null;
    const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
    const bottomNavTop = bottomNavEl ? bottomNavEl.getBoundingClientRect().top : window.innerHeight;
    const elInHeader = Boolean(headerEl && headerEl.contains(el));

    const pad = 6;
    let top = Math.max(4, rect.top - pad);
    let bottom = Math.min(window.innerHeight - 4, rect.bottom + pad);

    if (!elInHeader) {
      top = Math.max(headerBottom + 6, top);
      bottom = Math.min(bottomNavTop - 6, bottom);
    }

    const height = Math.max(32, bottom - top);
    const left = Math.max(6, rect.left - pad);
    const right = Math.min(window.innerWidth - 6, rect.right + pad);
    const width = Math.max(40, right - left);

    setSpotRect({
      top,
      left,
      width,
      height,
      inStickyHeader: elInHeader,
    });
  }, [isOpen, phase, isFunctionPresented, activeStep.targetSelector]);

  const scrollTargetIntoSafeView = useCallback((instant = false) => {
    const target = document.querySelector(activeStep.targetSelector) as HTMLElement | null;
    if (!target) return;

    const headerEl = document.querySelector('header') as HTMLElement | null;
    const bottomNavEl = document.querySelector(
      'nav[aria-label="Primary Mobile Navigation"]'
    ) as HTMLElement | null;
    const inStickyHeader = Boolean(headerEl && headerEl.contains(target));
    if (inStickyHeader) return;

    const mainScroll = document.getElementById('app-main-scroll');
    const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
    const bottomTop = bottomNavEl ? bottomNavEl.getBoundingClientRect().top : window.innerHeight - 64;
    const dockReserved = minimized ? 68 : window.innerWidth >= 768 ? 160 : 210;
    const safeTop = headerBottom + 18;
    const safeBottom = Math.min(bottomTop - 16, window.innerHeight - dockReserved);
    const rect = target.getBoundingClientRect();

    if (mainScroll) {
      const targetCenterY = rect.top + rect.height / 2;
      const safeMidY = safeTop + Math.max(120, safeBottom - safeTop) * 0.42;
      const delta = targetCenterY - safeMidY;
      if (Math.abs(delta) > 16 || rect.top < safeTop || rect.bottom > safeBottom) {
        mainScroll.scrollBy({
          top: delta,
          behavior: instant ? 'auto' : 'smooth',
        });
      }
    } else {
      target.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'center' });
    }
  }, [activeStep.targetSelector, minimized]);

  // Track viewport scroll, resize & live target DOM mutations (e.g., expanding Extras drawer)
  useEffect(() => {
    if (!isOpen || phase === 'language' || !isFunctionPresented) {
      setSpotRect(null);
      return;
    }

    scrollTargetIntoSafeView();
    computeAndSetSpotRect();

    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        computeAndSetSpotRect();
      });
    };

    const followTimer1 = window.setTimeout(computeAndSetSpotRect, 180);
    const followTimer2 = window.setTimeout(computeAndSetSpotRect, 420);

    let ro: ResizeObserver | null = null;
    const target = document.querySelector(activeStep.targetSelector) as HTMLElement | null;
    if (target && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleUpdate);
      ro.observe(target);
    }

    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true });

    return () => {
      window.clearTimeout(followTimer1);
      window.clearTimeout(followTimer2);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
    };
  }, [
    isOpen,
    phase,
    isFunctionPresented,
    stepIndex,
    currentScreen,
    minimized,
    activeStep.targetSelector,
    scrollTargetIntoSafeView,
    computeAndSetSpotRect,
  ]);

  const advanceToNextStep = useCallback(() => {
    runGenerationIdRef.current += 1;
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    setIsFunctionPresented(false);
    setSpotRect(null);

    if (stepIndexRef.current >= WEBSITE_GUIDE_STEPS.length - 1) {
      setPhase('finale');
      setMinimized(false);
      setVoiceStatus('idle');
      return;
    }

    setStepIndex((prev) => Math.min(WEBSITE_GUIDE_STEPS.length - 1, prev + 1));
  }, [clearAllTimers, stopAllAudio, stopDemoAndRestore]);

  // Advance immediately after speech finishes (brief 120ms frame settle — nothing runs after audio completes)
  const scheduleAdvanceAfterAudio = useCallback(
    (expectedRunId: number) => {
      if (isPausedRef.current || !audioFinishedRef.current) return;
      if (runGenerationIdRef.current !== expectedRunId) return;
      if (advancedForRunRef.current === expectedRunId) return;

      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }

      advanceTimerRef.current = window.setTimeout(() => {
        if (runGenerationIdRef.current !== expectedRunId) return;
        if (advancedForRunRef.current === expectedRunId) return;
        advancedForRunRef.current = expectedRunId;
        advanceToNextStep();
      }, 380);
    },
    [advanceToNextStep]
  );

  // Evaluate audio-synced demo cues for the active step at playback progress 0..1
  const syncStepDemoAtProgress = useCallback(
    (progress01: number, expectedRunId: number) => {
      if (runGenerationIdRef.current !== expectedRunId || isPausedRef.current) return;
      const stepObj = WEBSITE_GUIDE_STEPS[stepIndexRef.current] || WEBSITE_GUIDE_STEPS[0];
      if (!stepObj.syncDemoProgress) return;
      const clamped = Math.min(1, Math.max(0, progress01));
      try {
        stepObj.syncDemoProgress(demoActions, clamped, demoFiredRef.current);
      } catch {
        // ignore non-critical demo errors
      }
    },
    [demoActions]
  );

  // Begin crisp 90ms playback progress polling (keeps spotlight demos & progress bar in lockstep with voice)
  const startClockSyncedDemo = useCallback(
    (durationMs: number, expectedRunId: number, readElapsedMs: () => number) => {
      stopProgressPolling();
      const safeDuration = Math.max(1200, durationMs || 4500);
      const tick = () => {
        if (runGenerationIdRef.current !== expectedRunId || isPausedRef.current) return;
        const elapsed = Math.max(0, readElapsedMs());
        const ratio = Math.min(1, elapsed / safeDuration);
        setAudioProgressPct(Math.round(ratio * 100));
        syncStepDemoAtProgress(ratio, expectedRunId);
      };
      tick();
      progressPollTimerRef.current = window.setInterval(tick, 90);
    },
    [stopProgressPolling, syncStepDemoAtProgress]
  );

  // Ignite highlight, spotlight measurement, and t=0 demo cue synchronously with exact speech onset
  const igniteStepActionInSync = useCallback(
    (durationMs: number, expectedRunId: number) => {
      if (runGenerationIdRef.current !== expectedRunId) return;
      if (stepRevealedForRunRef.current === expectedRunId) return;
      stepRevealedForRunRef.current = expectedRunId;
      demoFiredRef.current.clear();

      setIsFunctionPresented(true);
      syncStepDemoAtProgress(0, expectedRunId);
      if (durationMs > 0) {
        playbackClockRef.current = {
          startedAt: Date.now(),
          durationMs,
          pausedElapsedMs: 0,
        };
      }
    },
    [syncStepDemoAtProgress]
  );

  // Ensure target screen + lazy module + DOM selector exist BEFORE starting speech
  const ensureScreenAndTargetReady = useCallback(
    async (
      targetScreen: ActiveScreen,
      selector: string,
      expectedRunId: number
    ): Promise<boolean> => {
      await preloadScreenChunk(targetScreen);
      if (runGenerationIdRef.current !== expectedRunId) return false;

      if (currentScreenRef.current !== targetScreen) {
        onNavigateScreenRef.current(targetScreen);
      }

      const deadline = Date.now() + 2600;
      while (Date.now() < deadline) {
        if (runGenerationIdRef.current !== expectedRunId) return false;
        if (currentScreenRef.current === targetScreen && document.querySelector(selector)) {
          // One extra animation frame for layout measurement readiness
          await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
          return runGenerationIdRef.current === expectedRunId;
        }
        await new Promise<void>((resolve) => window.setTimeout(resolve, 45));
      }
      return runGenerationIdRef.current === expectedRunId;
    },
    []
  );

  const scheduleUpcomingPrefetch = useCallback(
    (expectedRunId: number, currentIdx: number, activeLang: GuideVoiceLanguage | null) => {
      if (!activeLang || runGenerationIdRef.current !== expectedRunId) return;
      if (prefetchTimerRef.current) window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = window.setTimeout(() => {
        if (runGenerationIdRef.current !== expectedRunId || isPausedRef.current || isMutedRef.current) return;
        prioritizeGuideLanguageAudio(activeLang, viewerNameRef.current, currentIdx + 1);
      }, 120);
    },
    []
  );

  // Core Synchronized Step Runner:
  //   1. Prepare voice (fetch + decode) & target screen chunk in parallel
  //   2. Navigate & confirm target DOM element exists
  //   3. Speak + Spotlight + Proportional Live Demo ignite at exact same millisecond!
  useEffect(() => {
    if (!isOpen || phase !== 'running' || !language) return;
    const step = WEBSITE_GUIDE_STEPS[stepIndex] || WEBSITE_GUIDE_STEPS[0];

    const myRunId = ++runGenerationIdRef.current;
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    setIsFunctionPresented(false);
    setSpotRect(null);
    audioFinishedRef.current = false;

    const nameForNarration = viewerNameRef.current;
    const spokenScript = step.getNarration(language, nameForNarration);

    // Preload next step's screen module early; delay voice prefetch until active audio plays
    const nextStep = WEBSITE_GUIDE_STEPS[stepIndex + 1];
    if (nextStep) {
      void preloadScreenChunk(nextStep.screen);
    }

    const scheduleNextStepPrefetch = () => {
      scheduleUpcomingPrefetch(myRunId, stepIndex, language);
    };

    if (isPausedRef.current) {
      setVoiceStatus('paused');
      return;
    }

    // Start switching screen immediately in parallel (never wait on audio before navigating)
    if (currentScreenRef.current !== step.screen) {
      onNavigateScreenRef.current(step.screen);
    }

    // Muted flow: switch screen cleanly -> highlight + synced demo -> advance smoothly
    if (isMutedRef.current) {
      setVoiceStatus('muted');
      void (async () => {
        const ok = await ensureScreenAndTargetReady(step.screen, step.targetSelector, myRunId);
        if (!ok) return;
        const stayMs = Math.max(4600, step.minStayMs - 1000);
        scrollTargetIntoSafeView(true);
        igniteStepActionInSync(stayMs, myRunId);
        const startTs = Date.now();
        startClockSyncedDemo(stayMs, myRunId, () => Date.now() - startTs);
        audioFinishedRef.current = true;
        advanceTimerRef.current = window.setTimeout(() => {
          if (runGenerationIdRef.current !== myRunId) return;
          if (advancedForRunRef.current === myRunId) return;
          advancedForRunRef.current = myRunId;
          advanceToNextStep();
        }, stayMs);
      })();

      return () => {
        runGenerationIdRef.current += 1;
        clearAllTimers();
        stopDemoAndRestore();
      };
    }

    // Immediately show live tour state with zero waiting / loading / generating labels
    setVoiceStatus('speaking');
    const abortCtrl = new AbortController();
    abortControllerRef.current = abortCtrl;

    // Fallback when server voice is temporarily unreachable: keep spotlight + demo progress in sync visually.
    const runVisualStepWithoutVoice = async () => {
      const ready = await ensureScreenAndTargetReady(step.screen, step.targetSelector, myRunId);
      if (!ready || isPausedRef.current || isMutedRef.current) return;

      const estimatedMs = Math.max(step.minStayMs, Math.min(11000, spokenScript.length * 55));
      scrollTargetIntoSafeView(true);
      setVoiceStatus('visual-live');
      igniteStepActionInSync(estimatedMs, myRunId);
      const startTs = Date.now();
      startClockSyncedDemo(estimatedMs, myRunId, () => Date.now() - startTs);
      fallbackSpeechCancelRef.current = () => {
        stopProgressPolling();
        if (safetyTimerRef.current) {
          window.clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = null;
        }
      };
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = window.setTimeout(() => {
        if (runGenerationIdRef.current !== myRunId) return;
        finishPlaybackPresentation();
      }, estimatedMs);
    };

    const finishPlaybackPresentation = () => {
      stopDemoAndRestore();
      setIsFunctionPresented(false);
      setSpotRect(null);
      setAudioProgressPct(100);
      audioFinishedRef.current = true;
      scheduleAdvanceAfterAudio(myRunId);
    };

    const playViaWebAudioFallback = async (blob: Blob): Promise<boolean> => {
      const decoded = await decodeGuideWavBlob(blob);
      if (runGenerationIdRef.current !== myRunId || abortCtrl.signal.aborted) return true;
      if (!decoded) return false;

      const ready = await ensureScreenAndTargetReady(step.screen, step.targetSelector, myRunId);
      if (!ready || isPausedRef.current || isMutedRef.current) return true;
      scrollTargetIntoSafeView(true);

      const handle = playDecodedGuideAudio(decoded.buffer, {
        onStart: (exactDurationMs) => {
          if (runGenerationIdRef.current !== myRunId) return;
          setVoiceStatus('speaking');
          igniteStepActionInSync(exactDurationMs, myRunId);
          startClockSyncedDemo(exactDurationMs, myRunId, () => handle?.getElapsedMs() ?? 0);
          scheduleNextStepPrefetch();
        },
        onEnd: () => {
          if (runGenerationIdRef.current !== myRunId) return;
          finishPlaybackPresentation();
        },
        onBlocked: () => {
          if (runGenerationIdRef.current !== myRunId) return;
          setVoiceStatus('autoplay-blocked');
          igniteStepActionInSync(step.minStayMs, myRunId);
        },
      });

      if (!handle) return false;
      webAudioHandleRef.current = handle;
      return true;
    };

    const playViaHtmlAudio = async (
      blob: Blob,
      exactHeaderDurationMs: number | null,
      skipReadyWait = false
    ) => {
      if (!skipReadyWait) {
        const ready = await ensureScreenAndTargetReady(step.screen, step.targetSelector, myRunId);
        if (!ready || isPausedRef.current || isMutedRef.current) return;
      }

      // Position target immediately BEFORE audio begins so voice & screen start simultaneously
      scrollTargetIntoSafeView(true);
      if (!skipReadyWait) {
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        if (runGenerationIdRef.current !== myRunId || isPausedRef.current || isMutedRef.current) return;
      }

      const audioEl = audioRef.current;
      if (!audioEl) {
        const usedWebAudio = await playViaWebAudioFallback(blob);
        if (!usedWebAudio) await runVisualStepWithoutVoice();
        return;
      }

      const blobUrl = URL.createObjectURL(blob);
      activeBlobUrlRef.current = blobUrl;
      let metadataDurationMs = exactHeaderDurationMs || step.minStayMs;
      let startedPlay = false;

      audioEl.muted = false;
      audioEl.volume = 0.96;

      audioEl.onloadedmetadata = () => {
        if (runGenerationIdRef.current !== myRunId) return;
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
          metadataDurationMs = Math.round(audioEl.duration * 1000);
        }
      };

      audioEl.ontimeupdate = () => {
        if (runGenerationIdRef.current !== myRunId || isPausedRef.current) return;
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0.1) {
          const ratio = Math.min(1, Math.max(0, audioEl.currentTime / audioEl.duration));
          setAudioProgressPct(Math.round(ratio * 100));
          syncStepDemoAtProgress(ratio, myRunId);
        }
      };

      audioEl.onplaying = () => {
        if (runGenerationIdRef.current !== myRunId) return;
        startedPlay = true;
        const liveDurationMs =
          Number.isFinite(audioEl.duration) && audioEl.duration > 0
            ? Math.round(audioEl.duration * 1000)
            : metadataDurationMs;
        setVoiceStatus('speaking');
        igniteStepActionInSync(liveDurationMs, myRunId);
        startClockSyncedDemo(liveDurationMs, myRunId, () => audioEl.currentTime * 1000);
        scheduleNextStepPrefetch();
        if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = window.setTimeout(() => {
          if (runGenerationIdRef.current !== myRunId) return;
          finishPlaybackPresentation();
        }, Math.max(step.minStayMs, liveDurationMs) + 2500);
      };

      audioEl.onended = () => {
        if (runGenerationIdRef.current !== myRunId) return;
        if (safetyTimerRef.current) {
          window.clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = null;
        }
        finishPlaybackPresentation();
      };

      audioEl.onerror = () => {
        if (runGenerationIdRef.current !== myRunId || startedPlay) return;
        void (async () => {
          const usedWebAudio = await playViaWebAudioFallback(blob);
          if (!usedWebAudio && runGenerationIdRef.current === myRunId) {
            await runVisualStepWithoutVoice();
          }
        })();
      };

      audioEl.src = blobUrl;
      try {
        await audioEl.play();
      } catch (playErr: any) {
        if (runGenerationIdRef.current !== myRunId) return;
        const name = String(playErr?.name || '');
        const msg = String(playErr?.message || '');
        if (name === 'NotAllowedError' || /gesture|not allowed|interact/i.test(msg)) {
          setVoiceStatus('autoplay-blocked');
          igniteStepActionInSync(metadataDurationMs, myRunId);
        } else {
          const usedWebAudio = await playViaWebAudioFallback(blob);
          if (!usedWebAudio && runGenerationIdRef.current === myRunId) {
            await runVisualStepWithoutVoice();
          }
        }
      }
    };

    // Fast synchronous zero-wait path when audio is already in memory & target is on screen!
    const syncAudio = getSyncCachedGuideSpeech(language, spokenScript);
    const targetAlreadyMounted =
      currentScreenRef.current === step.screen && Boolean(document.querySelector(step.targetSelector));

    if (syncAudio && targetAlreadyMounted) {
      igniteStepActionInSync(syncAudio.durationMs || step.minStayMs, myRunId);
      void playViaHtmlAudio(syncAudio.blob, syncAudio.durationMs, true);
    } else if (syncAudio) {
      void playViaHtmlAudio(syncAudio.blob, syncAudio.durationMs, false);
    } else {
      // Cold uncached clip fallback: spotlight the element once mounted, but keep demo actions
      // locked strictly to real audio playback progress once playback starts.
      void (async () => {
        try {
          const readyPromise = ensureScreenAndTargetReady(step.screen, step.targetSelector, myRunId).then(
            (ok) => {
              if (ok && !isPausedRef.current && !isMutedRef.current) {
                scrollTargetIntoSafeView(true);
                setIsFunctionPresented(true);
              }
            }
          );
          const [blob] = await Promise.all([
            fetchGuideSpeechBlob(language, step.id, spokenScript, abortCtrl.signal),
            preloadScreenChunk(step.screen),
            readyPromise,
          ]);
          if (runGenerationIdRef.current !== myRunId || abortCtrl.signal.aborted) return;

          const exactHeaderDurationMs = await readWavBlobDurationMs(blob);
          if (runGenerationIdRef.current !== myRunId || abortCtrl.signal.aborted) return;

          await playViaHtmlAudio(blob, exactHeaderDurationMs, false);
        } catch (err: any) {
          if (err?.name === 'AbortError' || runGenerationIdRef.current !== myRunId) return;
          await runVisualStepWithoutVoice();
        }
      })();
    }

    return () => {
      runGenerationIdRef.current += 1;
      abortCtrl.abort();
      clearAllTimers();
      stopAllAudio();
      stopDemoAndRestore();
    };
    // Dependencies locked strictly to step progression & user replay triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, language, stepIndex, replayNonce]);

  const handleSelectLanguage = (picked: GuideVoiceLanguage) => {
    warmUpGuideAudioElement(audioRef.current);
    setLanguage(picked);
    setStepIndex(0);
    setIsPaused(false);
    isPausedRef.current = false;
    setPhase('running');
    setMinimized(true);

    const step0 = WEBSITE_GUIDE_STEPS[0];
    if (step0) {
      void preloadScreenChunk(step0.screen);
    }
    prioritizeGuideLanguageAudio(picked, viewerNameRef.current, 0);
  };

  const handleTapAutoplayUnlock = () => {
    warmUpGuideAudioElement(audioRef.current);
    const currentRunId = runGenerationIdRef.current;
    if (webAudioHandleRef.current && webAudioHandleRef.current.resume()) {
      setVoiceStatus('speaking');
      igniteStepActionInSync(activeStep.minStayMs, currentRunId);
      scheduleUpcomingPrefetch(currentRunId, stepIndex, language);
      return;
    }
    const audioEl = audioRef.current;
    if (!audioEl || !audioEl.src) {
      setReplayNonce((n) => n + 1);
      return;
    }
    audioEl
      .play()
      .then(() => {
        if (runGenerationIdRef.current !== currentRunId) return;
        const durMs =
          Number.isFinite(audioEl.duration) && audioEl.duration > 0
            ? Math.round(audioEl.duration * 1000)
            : activeStep.minStayMs;
        setVoiceStatus('speaking');
        igniteStepActionInSync(durMs, currentRunId);
        scheduleUpcomingPrefetch(currentRunId, stepIndex, language);
        if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = window.setTimeout(() => {
          if (runGenerationIdRef.current !== currentRunId) return;
          setAudioProgressPct(100);
          audioFinishedRef.current = true;
          scheduleAdvanceAfterAudio(currentRunId);
        }, Math.max(activeStep.minStayMs, durMs) + 3200);
      })
      .catch(() => {
        setReplayNonce((n) => n + 1);
      });
  };

  const handleTogglePause = () => {
    if (phase === 'finale') return;
    if (isPaused) {
      warmUpGuideAudioElement(audioRef.current);
      isPausedRef.current = false;
      setIsPaused(false);
      if (webAudioHandleRef.current && webAudioHandleRef.current.resume()) {
        setVoiceStatus('speaking');
        const waHandle = webAudioHandleRef.current;
        const durMs = playbackClockRef.current?.durationMs || activeStep.minStayMs;
        startClockSyncedDemo(durMs, runGenerationIdRef.current, () => waHandle.getElapsedMs());
        return;
      }
      const audioEl = audioRef.current;
      if (audioEl && audioEl.src && audioEl.paused && !audioEl.ended && !isMuted) {
        audioEl
          .play()
          .then(() => {
            setVoiceStatus('speaking');
            const liveDur =
              Number.isFinite(audioEl.duration) && audioEl.duration > 0
                ? Math.round(audioEl.duration * 1000)
                : activeStep.minStayMs;
            startClockSyncedDemo(liveDur, runGenerationIdRef.current, () => audioEl.currentTime * 1000);
          })
          .catch(() => setReplayNonce((n) => n + 1));
      } else if (isMuted) {
        setVoiceStatus('muted');
        scheduleAdvanceAfterAudio(runGenerationIdRef.current);
      } else {
        setReplayNonce((n) => n + 1);
      }
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      clearAllTimers();
      // Preserve spotlight & live demo preview in place while paused so resume stays synchronized
      if (webAudioHandleRef.current) {
        webAudioHandleRef.current.pause();
      }
      const audioEl = audioRef.current;
      if (audioEl && !audioEl.paused) {
        try {
          audioEl.pause();
        } catch {}
      }
      setVoiceStatus('paused');
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;

    if (nextMuted) {
      clearAllTimers();
      stopAllAudio();
      setVoiceStatus('muted');
      if (phase === 'running') {
        const stayMs = Math.max(4600, activeStep.minStayMs - 1000);
        if (!isFunctionPresented) {
          igniteStepActionInSync(stayMs, runGenerationIdRef.current);
        }
        audioFinishedRef.current = true;
        if (!isPaused) {
          const snapRunId = runGenerationIdRef.current;
          const startTs = Date.now();
          startClockSyncedDemo(stayMs, snapRunId, () => Date.now() - startTs);
          advanceTimerRef.current = window.setTimeout(() => {
            if (runGenerationIdRef.current !== snapRunId) return;
            advanceToNextStep();
          }, stayMs);
        }
      }
    } else if (phase === 'running' && !isPaused) {
      warmUpGuideAudioElement(audioRef.current);
      setReplayNonce((n) => n + 1);
    }
  };

  const handleReplayStep = () => {
    warmUpGuideAudioElement(audioRef.current);
    if (phase === 'finale') {
      setPhase('running');
      setStepIndex(0);
      setIsPaused(false);
      isPausedRef.current = false;
      setReplayNonce((n) => n + 1);
      return;
    }
    setIsPaused(false);
    isPausedRef.current = false;
    setReplayNonce((n) => n + 1);
  };

  const handleOpenLanguagePicker = () => {
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    setIsFunctionPresented(false);
    setSpotRect(null);
    setIsPaused(false);
    isPausedRef.current = false;
    setPhase('language');
    setMinimized(false);
    setVoiceStatus('idle');
    preloadGuideAudioDuringEntrance(language || 'en', viewerNameRef.current);
  };

  const handleCloseGuide = () => {
    runGenerationIdRef.current += 1;
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    writeGuideSession(null);
    setIsFunctionPresented(false);
    setSpotRect(null);
    onCloseRef.current();
  };

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const pointerLabelText =
    activeStep.pointerLabel[language || 'en'] || activeStep.pointerLabel.en;

  const getPointerCoords = () => {
    if (!spotRect) return null;
    const headerEl = document.querySelector('header') as HTMLElement | null;
    const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
    const tagWidth = 210;
    const clampedLeft = Math.max(
      10,
      Math.min(window.innerWidth - tagWidth - 10, spotRect.left + 8)
    );
    const fitsAbove = !spotRect.inStickyHeader && spotRect.top - 36 > headerBottom + 4;
    const top = fitsAbove
      ? spotRect.top - 36
      : Math.min(window.innerHeight - 132, spotRect.top + spotRect.height + 8);
    return { top, left: clampedLeft };
  };

  const pointerCoords = getPointerCoords();

  const statusText =
    phase === 'finale'
      ? copy.statusFinaleDone
      : voiceStatus === 'speaking'
      ? copy.statusSpeaking
      : voiceStatus === 'visual-live'
      ? copy.statusVisualLive
      : voiceStatus === 'autoplay-blocked'
      ? copy.statusTapAudio
      : voiceStatus === 'paused'
      ? copy.statusPaused
      : voiceStatus === 'muted'
      ? copy.statusMuted
      : copy.statusSpeaking;

  const waveClass = voiceStatus === 'speaking' ? 'is-speaking' : 'is-idle';

  return createPortal(
    <>
      {phase === 'running' && isFunctionPresented && spotRect && (
        <>
          <div
            aria-hidden="true"
            className="gb-guide-spotlight"
            style={{
              top: `${spotRect.top}px`,
              left: `${spotRect.left}px`,
              width: `${spotRect.width}px`,
              height: `${spotRect.height}px`,
            }}
          />
          {pointerCoords && (
            <div
              aria-hidden="true"
              className="gb-guide-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap max-w-[min(240px,calc(100vw-20px))] truncate"
              style={{
                top: `${pointerCoords.top}px`,
                left: `${pointerCoords.left}px`,
              }}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{pointerLabelText}</span>
            </div>
          )}
        </>
      )}

      {phase !== 'language' && minimized && (
        <div
          role="region"
          aria-label="Minimized AI Website Guide"
          className="fixed right-3 sm:right-5 bottom-[74px] sm:bottom-[78px] z-[75] flex flex-col items-end gap-2 max-w-[calc(100vw-1.5rem)]"
        >
          {voiceStatus === 'autoplay-blocked' && (
            <button
              type="button"
              onClick={handleTapAutoplayUnlock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] font-black text-xs shadow-xl cursor-pointer animate-bounce"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>{copy.playAiVoiceBtn}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[var(--bg-card)]/96 backdrop-blur-md border border-[var(--accent-primary)]/55 shadow-2xl text-[var(--text-primary)]">
            <button
              type="button"
              onClick={() => setMinimized(false)}
              className="inline-flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_10%,var(--bg-elevated))] border border-blue-500/65 hover:bg-[color-mix(in_srgb,var(--accent-primary)_16%,var(--bg-elevated))] transition-colors cursor-pointer min-w-0"
              title="Expand AI Website Guide controls"
            >
              <span className={`gb-voice-wave ${waveClass}`} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="text-xs font-extrabold whitespace-nowrap">
                {copy.resumePillLabel}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-card)] text-[10px] font-mono tabular-nums font-bold text-[var(--accent-primary)] border border-[var(--accent-primary)]/30">
                {stepIndex + 1}/{totalSteps}
              </span>
              <Maximize2 className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute AI voice' : 'Mute AI voice'}
              className={`w-8 h-8 rounded-xl flex items-center justify-center border cursor-pointer transition-colors shrink-0 ${
                isMuted
                  ? 'bg-rose-500/15 border-rose-500/75 text-rose-400'
                  : voiceStatus === 'speaking'
                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,var(--bg-elevated))] border-[var(--accent-primary)]/70 text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-elevated)] border-blue-500/60 hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleCloseGuide}
              aria-label={copy.closeBtn}
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-elevated)] border border-rose-500/75 hover:border-rose-400 text-rose-400 hover:text-rose-300 cursor-pointer transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {(phase === 'language' || !minimized) && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="GOALBEAM AI Website Guide"
          className="fixed left-3 right-3 sm:left-auto sm:right-5 bottom-[74px] sm:bottom-[78px] sm:w-[392px] z-[76] rounded-2xl bg-[var(--bg-card)]/96 backdrop-blur-md border border-[var(--accent-primary)]/45 shadow-2xl overflow-hidden text-[var(--text-primary)] animate-in fade-in slide-in-from-bottom-3"
        >
          {phase !== 'language' && (
            <div className="w-full h-1 bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--accent-primary)] to-amber-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}

          {phase === 'language' ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] border border-[var(--accent-primary)]/45 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-black tracking-tight text-[var(--text-primary)] truncate">
                      {viewerName ? `Welcome, ${viewerName}` : 'Choose Guide Voice'}
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      अपनी भाषा चुनें · Live Synced Tour
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseGuide}
                  aria-label="Close guide"
                  className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-rose-500/75 hover:border-rose-400 text-rose-400 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectLanguage('hi')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-blue-500/60 hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                      हिन्दी (Hindi)
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Warm Conversational Hindi Voice
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    चुनें →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLanguage('en')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-blue-500/60 hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                      English
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Warm Human Mentor Voice
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    Start →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLanguage('hinglish')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-blue-500/60 hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                      Hindi + English (Hinglish)
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Friendly Bilingual Mentor Voice
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    Shuru →
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] border border-[var(--accent-primary)]/35 text-[10px] font-mono tabular-nums font-black text-[var(--accent-primary)] whitespace-nowrap">
                    {copy.stepBadge(stepIndex + 1, totalSteps)}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--text-secondary)] truncate">
                    {copy.headerTitle}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleReplayStep}
                    aria-label={copy.replayBtn}
                    title={copy.replayBtn}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      isMuted
                        ? 'bg-rose-500/15 border-rose-500/75 text-rose-400'
                        : voiceStatus === 'speaking'
                        ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,var(--bg-elevated))] border-[var(--accent-primary)]/70 text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    aria-label="Minimize guide"
                    title="Minimize"
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseGuide}
                    aria-label={copy.closeBtn}
                    title={copy.closeBtn}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-rose-500/75 hover:border-rose-400 text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-black text-[var(--text-primary)] leading-snug break-words">
                  {activeStep.title[language || 'en']}
                </h3>
              </div>

              <div
                className={`relative overflow-hidden rounded-xl border px-3 py-2.5 transition-colors ${
                  voiceStatus === 'speaking'
                    ? 'bg-[color-mix(in_srgb,var(--accent-primary)_11%,var(--bg-elevated))] border-[var(--accent-primary)]/45'
                    : voiceStatus === 'paused'
                    ? 'bg-amber-500/10 border-amber-400/40'
                    : voiceStatus === 'muted'
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-color)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-color)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`gb-voice-wave ${waveClass}`} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span
                      className={`text-xs font-bold truncate ${
                        voiceStatus === 'speaking'
                          ? 'text-[var(--accent-primary)]'
                          : voiceStatus === 'paused'
                          ? 'text-amber-400'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>

                  {voiceStatus === 'autoplay-blocked' && (
                    <button
                      type="button"
                      onClick={handleTapAutoplayUnlock}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] font-black text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{copy.playAiVoiceBtn}</span>
                    </button>
                  )}
                </div>

                {voiceStatus === 'speaking' && audioProgressPct > 0 && (
                  <div className="mt-2 h-0.5 w-full rounded-full bg-[var(--border-color)]/60 overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-primary)] transition-[width] duration-200"
                      style={{ width: `${audioProgressPct}%` }}
                    />
                  </div>
                )}
              </div>

              {phase === 'finale' ? (
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleReplayStep}
                    className="px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{copy.replayBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenLanguagePicker}
                    className="px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{copy.languageBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseGuide}
                    className="px-2 py-2 rounded-xl bg-[var(--accent-primary)] border border-rose-500/80 text-[var(--text-inverse)] text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{copy.closeBtn}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{copy.resumeBtn}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{copy.pauseBtn}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      warmUpGuideAudioElement(audioRef.current);
                      advanceToNextStep();
                    }}
                    className="px-2 py-2 rounded-xl bg-[var(--accent-primary)] border border-blue-400/75 text-[var(--text-inverse)] text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    <span className="truncate">{copy.nextBtn}</span>
                    <SkipForward className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenLanguagePicker}
                    className="px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer min-w-0 truncate"
                  >
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{copy.languageBtn}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>,
    document.body
  );
};
