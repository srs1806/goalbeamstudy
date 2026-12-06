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
  fetchGuideSpeechBlob,
  enqueueGuideAudioPrefetch,
  clearGuidePrefetchQueue,
  warmUpGuideAudioElement,
  speakFallbackMaleBrowserVoice,
} from '../utils/guideTtsClient';
import {
  WEBSITE_GUIDE_STEPS,
  resolveGuideViewerName,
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
  | 'generating'
  | 'speaking'
  | 'paused'
  | 'muted'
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
    statusGenerating: string;
    statusSpeaking: string;
    statusFinaleDone: string;
    statusPaused: string;
    statusMuted: string;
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
    headerTitle: 'AI Website Guide',
    stepBadge: (cur, total) => `Step ${cur} of ${total}`,
    statusGenerating: 'Generating AI Voice...',
    statusSpeaking: 'AI Voice Explaining · Auto-moving...',
    statusFinaleDone: 'Tour Complete · Ready to Study',
    statusPaused: 'Paused',
    statusMuted: 'Muted · Highlighting Live',
    statusTapAudio: 'Tap to hear AI Voice',
    playAiVoiceBtn: 'Play AI Voice',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    nextBtn: 'Next',
    languageBtn: 'Language',
    replayBtn: 'Replay',
    closeBtn: 'Close',
    resumePillLabel: 'Resume Guide',
  },
  hi: {
    headerTitle: 'एआई वेबसाइट गाइड',
    stepBadge: (cur, total) => `चरण ${cur} / ${total}`,
    statusGenerating: 'एआई आवाज़ तैयार हो रही है...',
    statusSpeaking: 'एआई आवाज़ समझा रही है · स्वतः चल रहा है...',
    statusFinaleDone: 'टूर पूरा हुआ · पढ़ाई शुरू करें',
    statusPaused: 'रुका हुआ है',
    statusMuted: 'म्यूट · लाइव हाइलाइट सक्रिय',
    statusTapAudio: 'एआई आवाज़ सुनने के लिए टैप करें',
    playAiVoiceBtn: 'एआई आवाज़ चलाएं',
    pauseBtn: 'रोकें',
    resumeBtn: 'जारी रखें',
    nextBtn: 'अगला',
    languageBtn: 'भाषा',
    replayBtn: 'दोबारा सुनें',
    closeBtn: 'बंद करें',
    resumePillLabel: 'गाइड खोलें',
  },
  hinglish: {
    headerTitle: 'AI Website Guide',
    stepBadge: (cur, total) => `Step ${cur} / ${total}`,
    statusGenerating: 'Generating AI Voice...',
    statusSpeaking: 'AI Voice Explaining · Auto-moving...',
    statusFinaleDone: 'Tour Complete · Ready to Study',
    statusPaused: 'Paused',
    statusMuted: 'Muted · Live Highlights Active',
    statusTapAudio: 'Tap to hear AI Voice',
    playAiVoiceBtn: 'Play AI Voice',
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
  const activeBlobUrlRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fallbackCancelRef = useRef<(() => void) | null>(null);
  const demoCleanupRef = useRef<(() => void) | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const runGenerationIdRef = useRef<number>(0);

  // Sync flags for completion gating (Strict Sync Rule: wait for BOTH minStay & audio end)
  const stepActivatedAtRef = useRef<number>(0);
  const audioFinishedRef = useRef<boolean>(false);
  const effectiveStayMsRef = useRef<number>(6000);
  const isMutedRef = useRef<boolean>(isMuted);
  const isPausedRef = useRef<boolean>(isPaused);
  const prevIsOpenRef = useRef<boolean>(false);
  const stepRevealedForRunRef = useRef<number>(-1);
  const advancedForRunRef = useRef<number>(-1);

  const viewerName = useMemo(() => resolveGuideViewerName(profile), [profile]);
  const totalSteps = WEBSITE_GUIDE_STEPS.length;
  const activeStep = WEBSITE_GUIDE_STEPS[stepIndex] || WEBSITE_GUIDE_STEPS[0];
  const copy = UI_COPY[language || 'en'];

  // Ref-stabilized parent callbacks & mutable step readouts so effects never churn on parent re-renders
  const onNavigateScreenRef = useRef(onNavigateScreen);
  const onExpandExtrasRef = useRef(onExpandExtras);
  const onPreviewThemeRef = useRef(onPreviewTheme);
  const onRestoreThemeRef = useRef(onRestoreTheme);
  const onCloseRef = useRef(onClose);
  const viewerNameRef = useRef(viewerName);
  const stepIndexRef = useRef(stepIndex);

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

  // Create/retain persistent HTMLAudioElement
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

  const clearAllTimers = useCallback(() => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const stopDemoAndRestore = useCallback(() => {
    if (demoCleanupRef.current) {
      try {
        demoCleanupRef.current();
      } catch {}
      demoCleanupRef.current = null;
    }
    onExpandExtrasRef.current(false);
    onRestoreThemeRef.current();
  }, []);

  const stopAllAudio = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (fallbackCancelRef.current) {
      fallbackCancelRef.current();
      fallbackCancelRef.current = null;
    }
    const el = audioRef.current;
    if (el) {
      try {
        el.onloadedmetadata = null;
        el.onplaying = null;
        el.onended = null;
        el.onerror = null;
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch {}
    }
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  // Initialize or clean up ONLY on actual isOpen transitions (never mid-tour on re-renders)
  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (!isOpen) {
      if (wasOpen) {
        runGenerationIdRef.current += 1;
        clearAllTimers();
        stopAllAudio();
        stopDemoAndRestore();
        clearGuidePrefetchQueue();
        setIsFunctionPresented(false);
        setSpotRect(null);
        setVoiceStatus('idle');
        writeGuideSession(null);
      }
      return;
    }

    if (!wasOpen) {
      // Transitioned false -> true (fresh open or refresh restore)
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
      }
    }
  }, [isOpen, clearAllTimers, stopAllAudio, stopDemoAndRestore]);

  // Clean up runtime audio/timers on unmount without clearing persisted sessionStorage
  useEffect(() => {
    return () => {
      runGenerationIdRef.current += 1;
      clearAllTimers();
      stopAllAudio();
      if (demoCleanupRef.current) {
        try {
          demoCleanupRef.current();
        } catch {}
        demoCleanupRef.current = null;
      }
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

  const measureAndUpdateSpotlight = useCallback(
    (shouldScrollIntoView = false) => {
      if (!isOpen || phase === 'language' || !isFunctionPresented) {
        setSpotRect(null);
        return;
      }

      const target = document.querySelector(activeStep.targetSelector) as HTMLElement | null;
      if (!target) {
        setSpotRect(null);
        return;
      }

      const headerEl = document.querySelector('header') as HTMLElement | null;
      const bottomNavEl = document.querySelector('nav[aria-label="Primary Mobile Navigation"]') as HTMLElement | null;
      const inStickyHeader = Boolean(headerEl && headerEl.contains(target));

      if (shouldScrollIntoView && !inStickyHeader) {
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
          if (Math.abs(delta) > 24 || rect.top < safeTop || rect.bottom > safeBottom) {
            mainScroll.scrollBy({
              top: delta,
              behavior: 'smooth',
            });
          }
        } else {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      const updateBox = () => {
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

        const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
        const bottomNavTop = bottomNavEl
          ? bottomNavEl.getBoundingClientRect().top
          : window.innerHeight;
        const elInHeader = Boolean(headerEl && headerEl.contains(el));

        const pad = 6;
        let top = Math.max(4, rect.top - pad);
        let bottom = Math.min(window.innerHeight - 4, rect.bottom + pad);

        // Strict Non-Overlap Guard: non-header targets must never overlap sticky header or bottom bar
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
      };

      updateBox();
      const followTimer = window.setTimeout(updateBox, 380);
      return () => window.clearTimeout(followTimer);
    },
    [isOpen, phase, isFunctionPresented, activeStep.targetSelector, minimized]
  );

  // Track viewport scroll & resize cleanly while spotlight is visible
  useEffect(() => {
    if (!isOpen || phase === 'language' || !isFunctionPresented) {
      setSpotRect(null);
      return;
    }

    const cancelInitialFollow = measureAndUpdateSpotlight(true);
    let rafId = 0;

    const scheduleUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        measureAndUpdateSpotlight(false);
      });
    };

    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true });

    return () => {
      if (typeof cancelInitialFollow === 'function') cancelInitialFollow();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
    };
  }, [isOpen, phase, isFunctionPresented, stepIndex, currentScreen, minimized, measureAndUpdateSpotlight]);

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

  const scheduleAdvanceIfReady = useCallback(
    (expectedRunId?: number) => {
      if (isPausedRef.current || !audioFinishedRef.current) return;
      if (expectedRunId !== undefined) {
        if (runGenerationIdRef.current !== expectedRunId) return;
        if (advancedForRunRef.current === expectedRunId) return;
      }
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }

      const elapsed = Date.now() - stepActivatedAtRef.current;
      const minWaitRemaining = Math.max(0, effectiveStayMsRef.current - elapsed);
      // Add natural ~850ms breathing gap after narration stops before moving on
      const delayMs = Math.max(850, minWaitRemaining);
      const runIdSnapshot = expectedRunId ?? runGenerationIdRef.current;

      advanceTimerRef.current = window.setTimeout(() => {
        if (runGenerationIdRef.current !== runIdSnapshot) return;
        if (advancedForRunRef.current === runIdSnapshot) return;
        advancedForRunRef.current = runIdSnapshot;
        advanceToNextStep();
      }, delayMs);
    },
    [advanceToNextStep]
  );

  const activateStepFunctions = useCallback(
    (durationMs?: number, expectedRunId?: number) => {
      const targetRunId = expectedRunId ?? runGenerationIdRef.current;
      if (runGenerationIdRef.current !== targetRunId) return;

      const stepObj = WEBSITE_GUIDE_STEPS[stepIndexRef.current] || WEBSITE_GUIDE_STEPS[0];
      if (stepRevealedForRunRef.current !== targetRunId) {
        stepRevealedForRunRef.current = targetRunId;
        stepActivatedAtRef.current = Date.now();
      }
      const baseStay = stepObj.minStayMs;
      effectiveStayMsRef.current =
        durationMs && durationMs > 0 ? Math.max(baseStay, durationMs + 850) : baseStay;

      setIsFunctionPresented(true);

      // Run step's live demo safely (restored cleanly on exit/pause/close)
      if (!demoCleanupRef.current && stepObj.runDemo && !isPausedRef.current) {
        try {
          const cleanup = stepObj.runDemo(demoActions);
          if (typeof cleanup === 'function') {
            demoCleanupRef.current = cleanup;
          }
        } catch {
          // ignore non-critical demo errors
        }
      }
    },
    [demoActions]
  );

  // Navigate automatically to the target screen before running the step
  useEffect(() => {
    if (!isOpen || phase !== 'running' || !language) return;
    const step = WEBSITE_GUIDE_STEPS[stepIndex] || WEBSITE_GUIDE_STEPS[0];
    if (currentScreen !== step.screen) {
      onNavigateScreenRef.current(step.screen);
    }
  }, [isOpen, phase, language, stepIndex, currentScreen]);

  // Core step runner: Strict Sync Rule — generate audio FIRST, present functions ONLY once speaking starts
  useEffect(() => {
    if (!isOpen || phase !== 'running' || !language) return;
    const step = WEBSITE_GUIDE_STEPS[stepIndex] || WEBSITE_GUIDE_STEPS[0];
    if (currentScreen !== step.screen) return;

    const myRunId = ++runGenerationIdRef.current;
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    setIsFunctionPresented(false);
    setSpotRect(null);
    audioFinishedRef.current = false;

    const nameForNarration = viewerNameRef.current;
    const spokenScript = step.getNarration(language, nameForNarration);

    // Background prefetch next 2 steps cleanly via serialized queue
    for (let offset = 1; offset <= 2; offset++) {
      const nextStep = WEBSITE_GUIDE_STEPS[stepIndex + offset];
      if (nextStep) {
        enqueueGuideAudioPrefetch(
          language,
          nextStep.id,
          nextStep.getNarration(language, nameForNarration),
          offset
        );
      }
    }

    // If user muted audio manually: show highlights immediately and auto-advance cleanly
    if (isMutedRef.current) {
      setVoiceStatus('muted');
      activateStepFunctions(undefined, myRunId);
      audioFinishedRef.current = true;
      if (!isPausedRef.current) {
        advanceTimerRef.current = window.setTimeout(() => {
          if (runGenerationIdRef.current !== myRunId) return;
          if (advancedForRunRef.current === myRunId) return;
          advancedForRunRef.current = myRunId;
          advanceToNextStep();
        }, Math.max(4800, step.minStayMs - 1000));
      }
      return () => {
        runGenerationIdRef.current += 1;
        clearAllTimers();
        stopDemoAndRestore();
      };
    }

    if (isPausedRef.current) {
      setVoiceStatus('paused');
      return;
    }

    setVoiceStatus('generating');
    const abortCtrl = new AbortController();
    abortControllerRef.current = abortCtrl;

    const startBrowserFallback = () => {
      if (runGenerationIdRef.current !== myRunId) return;
      if (isPausedRef.current || isMutedRef.current) return;

      fallbackCancelRef.current = speakFallbackMaleBrowserVoice(spokenScript, language, {
        onStart: () => {
          if (runGenerationIdRef.current !== myRunId) return;
          setVoiceStatus('speaking');
          activateStepFunctions(Math.max(step.minStayMs, spokenScript.length * 64), myRunId);
        },
        onEnd: () => {
          if (runGenerationIdRef.current !== myRunId) return;
          audioFinishedRef.current = true;
          scheduleAdvanceIfReady(myRunId);
        },
        onError: () => {
          if (runGenerationIdRef.current !== myRunId) return;
          // If speech engine unavailable altogether, still present highlight and auto-advance cleanly
          setVoiceStatus('muted');
          activateStepFunctions(undefined, myRunId);
          audioFinishedRef.current = true;
          scheduleAdvanceIfReady(myRunId);
        },
      });
    };

    void (async () => {
      try {
        const blob = await fetchGuideSpeechBlob(
          language,
          step.id,
          spokenScript,
          abortCtrl.signal
        );
        if (runGenerationIdRef.current !== myRunId || abortCtrl.signal.aborted) return;

        const audioEl = audioRef.current;
        if (!audioEl) {
          startBrowserFallback();
          return;
        }

        const blobUrl = URL.createObjectURL(blob);
        activeBlobUrlRef.current = blobUrl;

        let metadataDurationMs = 0;

        const armSafetyCeiling = (durMs: number) => {
          if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
          const ceiling = Math.max(step.minStayMs, durMs) + 4500;
          safetyTimerRef.current = window.setTimeout(() => {
            if (runGenerationIdRef.current !== myRunId) return;
            audioFinishedRef.current = true;
            scheduleAdvanceIfReady(myRunId);
          }, ceiling);
        };

        // Attach onloadedmetadata BEFORE assigning src
        audioEl.onloadedmetadata = () => {
          if (runGenerationIdRef.current !== myRunId) return;
          if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
            metadataDurationMs = Math.round(audioEl.duration * 1000);
            effectiveStayMsRef.current = Math.max(
              step.minStayMs,
              metadataDurationMs + 850
            );
            if (stepRevealedForRunRef.current === myRunId) {
              armSafetyCeiling(metadataDurationMs);
            }
          }
        };

        audioEl.onplaying = () => {
          if (runGenerationIdRef.current !== myRunId) return;
          if (stepRevealedForRunRef.current === myRunId) return;
          setVoiceStatus('speaking');
          activateStepFunctions(metadataDurationMs || undefined, myRunId);
          armSafetyCeiling(metadataDurationMs || step.minStayMs);
        };

        audioEl.onended = () => {
          if (runGenerationIdRef.current !== myRunId) return;
          if (safetyTimerRef.current) {
            window.clearTimeout(safetyTimerRef.current);
            safetyTimerRef.current = null;
          }
          audioFinishedRef.current = true;
          scheduleAdvanceIfReady(myRunId);
        };

        audioEl.onerror = () => {
          if (runGenerationIdRef.current !== myRunId) return;
          startBrowserFallback();
        };

        audioEl.src = blobUrl;
        audioEl.load();

        try {
          await audioEl.play();
        } catch {
          if (runGenerationIdRef.current !== myRunId) return;
          // Autoplay blocked by browser: keep highlights hidden until user taps Play AI Voice
          setVoiceStatus('autoplay-blocked');
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || runGenerationIdRef.current !== myRunId) return;
        startBrowserFallback();
      }
    })();

    return () => {
      runGenerationIdRef.current += 1;
      abortCtrl.abort();
      clearAllTimers();
      stopAllAudio();
      stopDemoAndRestore();
    };
    // Dependencies intentionally locked to step progression & user replay triggers only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, language, stepIndex, currentScreen, replayNonce]);

  const handleSelectLanguage = (picked: GuideVoiceLanguage) => {
    warmUpGuideAudioElement(audioRef.current);
    setLanguage(picked);
    setStepIndex(0);
    setIsPaused(false);
    isPausedRef.current = false;
    setPhase('running');
    // Prompt spec: auto-minimize immediately into corner pill right after language choice
    setMinimized(true);

    // Prefetch first 2 audio clips immediately inside click flow
    const step0 = WEBSITE_GUIDE_STEPS[0];
    const step1 = WEBSITE_GUIDE_STEPS[1];
    const nameNow = viewerNameRef.current;
    if (step0) enqueueGuideAudioPrefetch(picked, step0.id, step0.getNarration(picked, nameNow), 0);
    if (step1) enqueueGuideAudioPrefetch(picked, step1.id, step1.getNarration(picked, nameNow), 1);
  };

  const handleTapAutoplayUnlock = () => {
    const audioEl = audioRef.current;
    if (!audioEl || !audioEl.src) {
      setReplayNonce((n) => n + 1);
      return;
    }
    const currentRunId = runGenerationIdRef.current;
    audioEl
      .play()
      .then(() => {
        if (runGenerationIdRef.current !== currentRunId) return;
        const durMs =
          Number.isFinite(audioEl.duration) && audioEl.duration > 0
            ? Math.round(audioEl.duration * 1000)
            : undefined;
        setVoiceStatus('speaking');
        if (stepRevealedForRunRef.current !== currentRunId) {
          activateStepFunctions(durMs, currentRunId);
        }
        if (durMs) {
          if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = window.setTimeout(() => {
            if (runGenerationIdRef.current !== currentRunId) return;
            audioFinishedRef.current = true;
            scheduleAdvanceIfReady(currentRunId);
          }, Math.max(activeStep.minStayMs, durMs) + 4500);
        }
      })
      .catch(() => {
        setReplayNonce((n) => n + 1);
      });
  };

  const handleTogglePause = () => {
    if (phase === 'finale') return;
    if (isPaused) {
      isPausedRef.current = false;
      setIsPaused(false);
      const audioEl = audioRef.current;
      if (audioEl && audioEl.src && audioEl.paused && !audioEl.ended && !isMuted) {
        audioEl
          .play()
          .then(() => {
            setVoiceStatus('speaking');
            if (!isFunctionPresented) activateStepFunctions();
          })
          .catch(() => setReplayNonce((n) => n + 1));
      } else if (isMuted) {
        setVoiceStatus('muted');
        scheduleAdvanceIfReady(runGenerationIdRef.current);
      } else {
        setReplayNonce((n) => n + 1);
      }
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      clearAllTimers();
      stopDemoAndRestore();
      const audioEl = audioRef.current;
      if (audioEl && !audioEl.paused) {
        try {
          audioEl.pause();
        } catch {}
      }
      if (fallbackCancelRef.current) {
        fallbackCancelRef.current();
        fallbackCancelRef.current = null;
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
      stopDemoAndRestore();
      setVoiceStatus('muted');
      if (!isFunctionPresented && phase === 'running') {
        activateStepFunctions();
      }
      audioFinishedRef.current = true;
      if (!isPaused && phase === 'running') {
        advanceTimerRef.current = window.setTimeout(() => {
          advanceToNextStep();
        }, 4500);
      }
    } else if (phase === 'running' && !isPaused) {
      setReplayNonce((n) => n + 1);
    }
  };

  const handleReplayStep = () => {
    if (phase === 'finale') {
      setPhase('running');
      setStepIndex(0);
      setIsPaused(false);
      setReplayNonce((n) => n + 1);
      return;
    }
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
  };

  const handleOpenLanguagePicker = () => {
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    clearGuidePrefetchQueue();
    setIsFunctionPresented(false);
    setSpotRect(null);
    setIsPaused(false);
    setPhase('language');
    setMinimized(false);
    setVoiceStatus('idle');
  };

  const handleCloseGuide = () => {
    runGenerationIdRef.current += 1;
    clearAllTimers();
    stopAllAudio();
    stopDemoAndRestore();
    clearGuidePrefetchQueue();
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

  // Compute safe non-overlapping coordinates for 📍 <Section Name> pointer tag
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
      : voiceStatus === 'generating'
      ? copy.statusGenerating
      : voiceStatus === 'speaking'
      ? copy.statusSpeaking
      : voiceStatus === 'autoplay-blocked'
      ? copy.statusTapAudio
      : voiceStatus === 'paused'
      ? copy.statusPaused
      : voiceStatus === 'muted'
      ? copy.statusMuted
      : copy.statusGenerating;

  const waveClass =
    voiceStatus === 'speaking'
      ? 'is-speaking'
      : voiceStatus === 'generating'
      ? 'is-generating'
      : 'is-idle';

  return createPortal(
    <>
      {/* Live Spotlight & Pointer Tag (Shown ONLY when AI Voice is actually speaking / muted live) */}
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
              className="gb-guide-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap max-w-[240px] truncate"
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

      {/* MINIMIZED CORNER PILL (Floating bottom-right above BottomNav) */}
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

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[var(--bg-card)]/95 backdrop-blur-md border border-[var(--accent-primary)]/60 shadow-2xl text-[var(--text-primary)]">
            <button
              type="button"
              onClick={() => setMinimized(false)}
              className="inline-flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer min-w-0"
              title="Expand AI Website Guide controls"
            >
              <span className={`gb-voice-wave ${waveClass}`} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="text-xs font-extrabold whitespace-nowrap">
                {copy.resumePillLabel}
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold text-[var(--accent-primary)]">
                {stepIndex + 1}/{totalSteps}
              </span>
              <Maximize2 className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute AI voice' : 'Mute AI voice'}
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleCloseGuide}
              aria-label={copy.closeBtn}
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-rose-400 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* EXPANDED ON-PAGE FLOATING DOCK (Stage 0 Language Selection OR Voice-First Controls) */}
      {(phase === 'language' || !minimized) && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="GOALBEAM AI Website Guide"
          className="fixed left-3 right-3 sm:left-auto sm:right-5 bottom-[74px] sm:bottom-[78px] sm:w-[376px] z-[76] rounded-2xl bg-[var(--bg-card)]/96 backdrop-blur-md border border-[var(--border-color)] shadow-2xl overflow-hidden text-[var(--text-primary)] animate-in fade-in slide-in-from-bottom-3"
        >
          {/* Progress Bar */}
          {phase !== 'language' && (
            <div className="w-full h-1 bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}

          {phase === 'language' ? (
            /* STAGE 0: ONLY 3 LANGUAGE CHOICES (No transcript, auto-minimizes on pick) */
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Languages className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-black tracking-tight text-[var(--text-primary)] truncate">
                      {viewerName ? `Welcome, ${viewerName}` : 'Choose Guide Language'}
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      अपनी भाषा चुनें · Choose voice language
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseGuide}
                  aria-label="Close guide"
                  className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-rose-400 text-[var(--text-secondary)] hover:text-rose-400 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectLanguage('hi')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    हिन्दी (Hindi)
                  </span>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    चुनें →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLanguage('en')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    English
                  </span>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    Start →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLanguage('hinglish')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_14%,var(--bg-elevated))] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    Hindi + English (Hinglish)
                  </span>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)]">
                    Shuru →
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* STAGE 1+: STRICT VOICE-FIRST DOCK (ZERO WRITTEN TRANSCRIPT / SUBTITLES) */
            <div className="p-3.5 space-y-3">
              {/* Dock Header: Step Progress + Icon Controls */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-mono tabular-nums font-black text-[var(--accent-primary)] whitespace-nowrap">
                    {copy.stepBadge(stepIndex + 1, totalSteps)}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)] text-xs">
                    ·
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
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    aria-label="Minimize guide"
                    title="Minimize"
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseGuide}
                    aria-label={copy.closeBtn}
                    title={copy.closeBtn}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-rose-400 text-[var(--text-secondary)] hover:text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Current Feature Heading (NO spoken narration text) */}
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[var(--text-primary)] leading-snug break-words">
                  {activeStep.title[language || 'en']}
                </h3>
              </div>

              {/* Compact Voice Status Bar with 5-Bar Live AI Waveform */}
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3 py-2 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`gb-voice-wave ${waveClass}`} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="text-[11px] font-bold text-[var(--text-secondary)] truncate">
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

              {/* Playback Controls */}
              {phase === 'finale' ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleReplayStep}
                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.replayBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenLanguagePicker}
                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.languageBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseGuide}
                    className="px-2.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.closeBtn}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.resumeBtn}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.pauseBtn}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={advanceToNextStep}
                    className="px-2.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>{copy.nextBtn}</span>
                    <SkipForward className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenLanguagePicker}
                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.languageBtn}</span>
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
