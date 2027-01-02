/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { flushSync } from 'react-dom';
import { 
  Profile, 
  TrackerState, 
  ActiveScreen, 
  ThemeMode, 
  FontMode,
  LanguageMode,
  StageKey, 
  StageStatus,
  BoardPracticeTab
} from './types/tracker';
import { 
  loadTrackerState, 
  saveTrackerState, 
  applyThemeToDOM, 
  saveTheme, 
  applyFontToDOM,
  saveFont,
  resetTrackerState,
  resetChapterActivities,
  updateStreak,
  syncStreakOnRollover,
  checkAndApplyMonthlyAutoSync,
  saveLanguage 
} from './utils/storage';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { Dashboard } from './components/Dashboard';
import { LockedFeatureOverlay } from './components/LockedFeatureOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SEOContent } from './components/SEOContent';
import { BlinkingHeart } from './components/BlinkingHeart';
import {
  LaunchPortalTransition,
  LaunchTransitionMode,
  BrandLogoTargetKind,
} from './components/LaunchPortalTransition';
import { UpdateHistoryDrawer } from './components/UpdateHistoryDrawer';
import { WhatsNewToaster } from './components/WhatsNewToaster';
import { ThemeTransitionOverlay, ActiveModeTransition } from './components/ThemeTransitionOverlay';
import { attachScrollChoreography } from './utils/scrollChoreography';
import { useFeatureUpdates } from './hooks/useFeatureUpdates';
import { FEATURE_UPDATES, type FeatureUpdateEntry } from './data/featureUpdates';

import {
  loadOnboarding,
  loadChaptersView,
  loadPracticeView,
  loadPlannerView,
  loadInsightsView,
  loadResourcesView,
  loadSettingsView,
} from './utils/pagePreloader';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import {
  getInMemoryAuthToken,
  getInMemoryAuthUsername,
  isCloudAuthDecisionPending,
  saveAccountProfile,
  subscribeCloudProfile,
  logoutAccount,
  setInMemoryAuthSession,
} from './utils/accountSync';

const Onboarding = lazy(() => loadOnboarding().then((m) => ({ default: m.Onboarding })));

const ENABLE_FALLING_SNOW = import.meta.env.VITE_ENABLE_FALLING_SNOW === 'true';
const FALLING_SNOW_START_MS = Date.parse('2026-12-24T00:00:00Z');
const FALLING_SNOW_END_MS = Date.parse('2026-12-31T00:00:00Z');
const isFallingSnowWindowActive = (): boolean => {
  const now = Date.now();
  return now >= FALLING_SNOW_START_MS && now < FALLING_SNOW_END_MS;
};
const LazyFallingSnowCanvas = ENABLE_FALLING_SNOW
  ? lazy(() => import('./components/seasonal/FallingSnowCanvas'))
  : null;
const ChaptersView = lazy(() => loadChaptersView().then((m) => ({ default: m.ChaptersView })));
const PracticeView = lazy(() => loadPracticeView().then((m) => ({ default: m.PracticeView })));
const PlannerView = lazy(() => loadPlannerView().then((m) => ({ default: m.PlannerView })));
const InsightsView = lazy(() => loadInsightsView().then((m) => ({ default: m.InsightsView })));
const ResourcesView = lazy(() => loadResourcesView().then((m) => ({ default: m.ResourcesView })));
const SettingsView = lazy(() => loadSettingsView().then((m) => ({ default: m.SettingsView })));
import { CLASS_10_SUBJECTS, STAGES_CONFIG } from './data/chaptersData';
import { getStagesForSubject } from './data/stagesCatalog';
import type { ResourceCategory } from './data/resourcesData';
import { checkExamOverAndAutoReset } from './utils/academicYear';
import {
  resolveScreenFromPath,
  applyRouteSEOMetadata,
  getScreenHref,
  SCREEN_SEO_MAP,
} from './utils/seoMetadata';
import { ArrowLeft, PartyPopper, Check, X } from 'lucide-react';
import { IconFrame } from './components/ui/IconFrame';
import { playSoftStartupChime, playModeSwitchHarmonic } from './utils/audio';

const GUEST_DEFAULT_SUBJECT_IDS = ['maths', 'science', 'sst', 'english', 'hindi_b', 'it_402'];

const GUEST_EXAM_SYLLABUS: Record<string, string[]> = CLASS_10_SUBJECTS.reduce(
  (acc, sub) => {
    if (GUEST_DEFAULT_SUBJECT_IDS.includes(sub.id)) {
      acc[sub.id] = sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
    }
    return acc;
  },
  {} as Record<string, string[]>
);

const GUEST_PREVIEW_PROFILE: Profile = {
  id: 'guest-preview',
  name: 'Class 10 Scholar',
  grade: 10,
  board: 'CBSE',
  targetPercentage: 95,
  firstPaperDate: '15/02/2027',
  targetExamName: 'Board Exam (Finals)',
  pomodoroMinutes: 25,
  dailyHourGoal: 4,
  selectedSubjectIds: GUEST_DEFAULT_SUBJECT_IDS,
  selectedStages: STAGES_CONFIG,
  examSyllabus: GUEST_EXAM_SYLLABUS,
  progress: {},
  streak: { count: 0, lastActiveDate: '' },
  xp: 0,
  focusPoints: 0,
  totalFocusMinutes: 0,
  treesGrown: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export default function App() {
  const [trackerState, setTrackerState] = useState<TrackerState>(() => {
    const loaded = loadTrackerState();
    applyThemeToDOM(loaded.theme);
    applyFontToDOM(loaded.fontFamily);
    const { state: autoSynced } = checkAndApplyMonthlyAutoSync(loaded);
    const syncedProfiles = autoSynced.profiles.map((p) =>
      p.id === (autoSynced.activeProfileId || autoSynced.profiles[0]?.id) ? syncStreakOnRollover(p) : p
    );
    return {
      ...autoSynced,
      profiles: syncedProfiles,
    };
  });

  const [currentScreen, setCurrentScreen] = useState<ActiveScreen>('dashboard');
  const [practiceInitialTab, setPracticeInitialTab] = useState<BoardPracticeTab>('digraj');
  const [practiceInitialSubjectId, setPracticeInitialSubjectId] = useState<string | undefined>(undefined);
  const [practiceInitialChapterId, setPracticeInitialChapterId] = useState<string | undefined>(undefined);
  const [practiceMcqSource, setPracticeMcqSource] = useState<'standard' | 'digraj'>('digraj');
  const [practicePresetStamp, setPracticePresetStamp] = useState<number>(0);
  const [cloudAuthSessionTick, setCloudAuthSessionTick] = useState<number>(0);
  const [onboardingInitialSignIn, setOnboardingInitialSignIn] = useState<boolean>(false);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState<boolean>(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const hasNormalizedInitialPathRef = useRef<boolean>(false);
  const hasVerifiedCookieSessionRef = useRef<boolean>(Boolean(auth.currentUser?.uid || getInMemoryAuthToken()));
  const lastSyncedSignatureRef = useRef<string>('');
  const lastCloudAckSignatureRef = useRef<string>('');
  const lastKnownServerSyncAtRef = useRef<string>('');
  const hydratedUidRef = useRef<string | null>(null);
  const hasPendingLocalSyncRef = useRef<boolean>(false);
  const latestProfileToSyncRef = useRef<Profile | null>(null);

  const getProfileSyncSignature = (prof: Profile | null): string => {
    if (!prof) return '';
    const { lastCloudSyncedAt: _omitSyncAt, ...rest } = prof;
    return JSON.stringify(rest);
  };

  const handleNavigateToPractice = (
    tab: BoardPracticeTab,
    subjectId?: string,
    chapterId?: string,
    mcqSource: 'standard' | 'digraj' = 'standard'
  ) => {
    const resolvedSubjectId = subjectId || (mcqSource === 'digraj' ? 'sst' : undefined);
    const resolvedMcqSource =
      resolvedSubjectId === 'sst' || mcqSource === 'digraj' ? 'digraj' : 'standard';

    setPracticeInitialTab(tab);
    setPracticeInitialSubjectId(resolvedSubjectId);
    setPracticeInitialChapterId(chapterId);
    setPracticeMcqSource(resolvedMcqSource);
    setPracticePresetStamp((n) => n + 1);
    setCurrentScreen('practice');
  };

  // Launch & Onboarding transition state (always opens with the GOALBEAM entrance video)
  const [transitionState, setTransitionState] = useState<{
    isOpen: boolean;
    mode: LaunchTransitionMode;
    studentName: string;
    targetPercentage: number;
    firstPaperDate: string;
    streakDays: number;
    selectedSubjectsCount: number;
    force?: boolean;
  } | null>(() => {
    const prof =
      trackerState.profiles.find((p) => p.id === trackerState.activeProfileId) ||
      trackerState.profiles[0] ||
      GUEST_PREVIEW_PROFILE;
    return {
      isOpen: true,
      mode: 'welcome-launch',
      studentName: prof.name,
      targetPercentage: prof.targetPercentage,
      firstPaperDate: prof.firstPaperDate,
      streakDays: prof.streak?.count ?? 0,
      selectedSubjectsCount: (prof.selectedSubjectIds || []).length || 5,
    };
  });

  const [entrancePhase, setEntrancePhase] = useState<'pending' | 'gliding' | 'revealing' | 'ready'>('pending');
  const [forceTargetsTabNonce, setForceTargetsTabNonce] = useState<number>(0);
  const [isFallingSnowActive, setIsFallingSnowActive] = useState<boolean>(
    () => ENABLE_FALLING_SNOW && isFallingSnowWindowActive()
  );

  useEffect(() => {
    if (!ENABLE_FALLING_SNOW) return;

    let cutoffTimer: number | undefined;
    const syncSnowWindow = () => {
      const active = isFallingSnowWindowActive();
      setIsFallingSnowActive(active);
      if (cutoffTimer !== undefined) {
        window.clearTimeout(cutoffTimer);
        cutoffTimer = undefined;
      }
      if (active) {
        const msLeft = FALLING_SNOW_END_MS - Date.now();
        if (msLeft > 0 && msLeft < 2_147_000_000) {
          cutoffTimer = window.setTimeout(syncSnowWindow, msLeft + 50);
        }
      }
    };

    syncSnowWindow();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncSnowWindow();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      if (cutoffTimer !== undefined) {
        window.clearTimeout(cutoffTimer);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);
  const [landingTarget, setLandingTarget] = useState<BrandLogoTargetKind>('hero');
  const entranceRevealTimerRef = useRef<number | null>(null);

  const startEntranceTransition = (payload: {
    mode: LaunchTransitionMode;
    studentName: string;
    targetPercentage: number;
    firstPaperDate: string;
    streakDays: number;
    selectedSubjectsCount: number;
    force?: boolean;
  }) => {
    if (entranceRevealTimerRef.current) {
      window.clearTimeout(entranceRevealTimerRef.current);
      entranceRevealTimerRef.current = null;
    }
    setEntrancePhase('pending');
    setTransitionState({ isOpen: true, ...payload });
  };

  useEffect(() => {
    return () => {
      if (entranceRevealTimerRef.current) {
        window.clearTimeout(entranceRevealTimerRef.current);
      }
    };
  }, []);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(CLASS_10_SUBJECTS[0].id);
  const [autoResetNotification, setAutoResetNotification] = useState<string | null>(null);
  const [activeLegalModal, setActiveLegalModal] = useState<'about' | 'privacy' | 'disclaimer' | null>(null);
  const [isUpdateHistoryOpen, setIsUpdateHistoryOpen] = useState<boolean>(false);
  const {
    historyUpdates: featureHistoryUpdates,
    dismissedSet: dismissedFeatureUpdateIds,
    unreadCount: unreadFeatureUpdatesCount,
    nextToastUpdate,
    nextToastPayload,
    markAsRead: markFeatureUpdateRead,
    markManyAsRead: markManyFeatureUpdatesRead,
    markAllAsRead: markAllFeatureUpdatesRead,
    snoozeMany: snoozeManyFeatureUpdates,
    refreshLiveUpdates,
  } = useFeatureUpdates();
  const [settingsInitialSection, setSettingsInitialSection] = useState<'cloud' | 'goals' | null>(null);
  const [isUpdatingFormInPlace, setIsUpdatingFormInPlace] = useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);
  const [modeTransition, setModeTransition] = useState<ActiveModeTransition | null>(null);
  const modeTransitionTimersRef = useRef<number[]>([]);
  const modeTransitionTokenRef = useRef<number>(0);
  const activeViewTransitionRef = useRef<{ skipTransition?: () => void } | null>(null);

  const clearModeTransitionTimers = useCallback(() => {
    modeTransitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    modeTransitionTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearModeTransitionTimers();
      if (typeof document !== 'undefined') {
        document.documentElement.classList.remove(
          'theme-palette-melt',
          'theme-iris-vt',
          'theme-logo-iris-dark',
          'theme-logo-iris-light'
        );
      }
    };
  }, [clearModeTransitionTimers]);

  // Resource View Filter Props (passed when jumping from Chapters)
  const [resourcesSubjectFilter, setResourcesSubjectFilter] = useState<string>('all');
  const [resourcesCategoryFilter, setResourcesCategoryFilter] = useState<ResourceCategory | 'all'>('all');
  const [resourcesSearchQuery, setResourcesSearchQuery] = useState<string>('');

  // Target Chapter Focus state for app-native view transition redirect
  const [targetChapterFocus, setTargetChapterFocus] = useState<{
    subjectId: string;
    chapterId: string;
    stageKey?: string;
    timestamp: number;
  } | null>(null);

  const handleNavigateToChapterTarget = (
    subjectId: string,
    chapterId: string,
    stageKey?: string
  ) => {
    const performTransition = () => {
      setSelectedSubjectId(subjectId);
      setTargetChapterFocus({
        subjectId,
        chapterId,
        stageKey,
        timestamp: Date.now(),
      });
      setCurrentScreen('chapters');
    };

    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (document as any).startViewTransition(() => {
        performTransition();
      });
    } else {
      performTransition();
    }
  };

  const mainScrollRef = useRef<HTMLElement>(null);

  const resetScrollToTop = () => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
      mainScrollRef.current.scrollLeft = 0;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  };

  // Disable browser scroll restoration so every refresh/reopen starts cleanly at the top of Home
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {}
    resetScrollToTop();
  }, []);

  // Ensure landing on Home after launch transition finishes is always at top
  useEffect(() => {
    if (entrancePhase === 'ready' && currentScreen === 'dashboard') {
      resetScrollToTop();
      const rafId = window.requestAnimationFrame(() => resetScrollToTop());
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [entrancePhase]);

  // Always open every new section/screen from the very top (never preserve prior screen's bottom scroll)
  useLayoutEffect(() => {
    resetScrollToTop();
    const rafId = window.requestAnimationFrame(() => {
      resetScrollToTop();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [currentScreen]);

  // Sync clean SEO URLs, browser back/forward history, and dynamic route metadata
  useEffect(() => {
    applyRouteSEOMetadata(currentScreen);
    if (typeof window === 'undefined') return;
    const targetPath = getScreenHref(currentScreen);
    const normCurrent = window.location.pathname.replace(/\/+$/, '') || '/';
    const normTarget = targetPath.replace(/\/+$/, '') || '/';

    if (!hasNormalizedInitialPathRef.current) {
      hasNormalizedInitialPathRef.current = true;
      const hasNotifAction = window.location.search.includes('action=');
      if (!hasNotifAction && (normCurrent !== normTarget || window.location.search.includes('q='))) {
        window.history.replaceState({ screen: currentScreen }, '', targetPath);
      }
      return;
    }

    if (normCurrent !== normTarget) {
      window.history.pushState({ screen: currentScreen }, '', targetPath);
    }
  }, [currentScreen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const resolved = resolveScreenFromPath(window.location.pathname);
      if (resolved) {
        setCurrentScreen(resolved);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync state changes to LocalStorage
  useEffect(() => {
    saveTrackerState(trackerState);
  }, [trackerState]);

  // Check if exams are over + 5 days have passed -> automatic reset for new academic year
  useEffect(() => {
    const result = checkExamOverAndAutoReset(trackerState);
    if (result.hasAutoReset) {
      setTrackerState(result.state);
      setAutoResetNotification(result.message);
    }
  }, []);

  const handleSimulateAutoReset = () => {
    const result = checkExamOverAndAutoReset(trackerState, true);
    setTrackerState(result.state);
    setAutoResetNotification(result.message);
  };

  // Apply theme whenever it changes
  useEffect(() => {
    applyThemeToDOM(trackerState.theme);
  }, [trackerState.theme]);

  // Apply font whenever it changes
  useEffect(() => {
    applyFontToDOM(trackerState.fontFamily);
  }, [trackerState.fontFamily]);

  // Active profile
  const activeProfile = trackerState.profiles.find(
    (p) => p.id === trackerState.activeProfileId
  ) || trackerState.profiles[0] || null;

  // Bidirectional staggered one-by-one scroll choreography (left, right, bottom, fade; entrance & exit up/down)
  useEffect(() => {
    if (currentScreen === 'onboarding') return;
    const scrollEl = mainScrollRef.current;
    if (!scrollEl) return;
    return attachScrollChoreography(scrollEl, currentScreen);
  }, [currentScreen, activeProfile?.id]);

  // Auto-count the active profile's daily streak once on first visit each study day (after 5:00 AM rollover);
  // refreshes, repeat visits, and cloud hydrations on the same day never recount it.
  useEffect(() => {
    if (!activeProfile?.id) return;

    const syncActiveProfileStreak = () => {
      setTrackerState((prev) => {
        const current = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
        if (!current) return prev;
        const updated = syncStreakOnRollover(current);
        if (
          updated === current &&
          updated.streak?.count === current.streak?.count &&
          updated.streak?.lastActiveDate === current.streak?.lastActiveDate
        ) {
          return prev;
        }
        return {
          ...prev,
          profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
        };
      });
    };

    syncActiveProfileStreak();
    const interval = window.setInterval(syncActiveProfileStreak, 60000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncActiveProfileStreak();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [activeProfile?.id, activeProfile?.streak?.lastActiveDate]);

  // Auth Readiness Gate: Subscribe to Firebase Auth state changes
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUid(user ? user.uid : null);
      hasVerifiedCookieSessionRef.current = Boolean(user);
      if (!user) {
        hydratedUidRef.current = null;
      }
      setFirebaseAuthReady(true);
    });
    return () => unsubscribeAuth();
  }, []);

  // Real-time Two-Way Cloud Sync via Firestore onSnapshot (no interval polling)
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUid) return;

    const unsubscribe = subscribeCloudProfile(
      firebaseUid,
      ({ profile: incoming, lastSyncedAt: serverUpdatedAt }) => {
        if (isCloudAuthDecisionPending()) return;
        const wasFirstHydration = hydratedUidRef.current !== firebaseUid;
        hydratedUidRef.current = firebaseUid;

        if (hasPendingLocalSyncRef.current && !wasFirstHydration) return;

        const incomingSig = getProfileSyncSignature(incoming);
        const isDifferentFromLocal =
          incomingSig !== lastSyncedSignatureRef.current &&
          incomingSig !== lastCloudAckSignatureRef.current;

        if (incomingSig && (wasFirstHydration || isDifferentFromLocal)) {
          lastKnownServerSyncAtRef.current = serverUpdatedAt;
          lastSyncedSignatureRef.current = incomingSig;
          lastCloudAckSignatureRef.current = incomingSig;
          setTrackerState((prev) => {
            const exists = prev.profiles.some((p) => p.id === incoming.id);
            const nextProfiles = exists
              ? prev.profiles.map((p) => (p.id === incoming.id ? incoming : p))
              : [...prev.profiles, incoming];
            return {
              ...prev,
              activeProfileId: incoming.id,
              profiles: nextProfiles,
            };
          });
          setCloudAuthSessionTick((t) => t + 1);
        } else if (serverUpdatedAt) {
          lastKnownServerSyncAtRef.current = serverUpdatedAt;
        }
      },
      (error) => {
        console.warn('Firestore live sync listener error:', error);
      },
      () => {
        hydratedUidRef.current = firebaseUid;
        setCloudAuthSessionTick((t) => t + 1);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [firebaseAuthReady, firebaseUid]);

  // Debounced Auto-Push active profile updates to Firestore whenever local state changes
  useEffect(() => {
    if (
      !firebaseAuthReady ||
      !firebaseUid ||
      hydratedUidRef.current !== firebaseUid ||
      !activeProfile ||
      activeProfile.id === 'guest-preview'
    ) {
      return;
    }

    const sig = getProfileSyncSignature(activeProfile);
    if (!sig || sig === lastSyncedSignatureRef.current || sig === lastCloudAckSignatureRef.current) {
      return;
    }

    hasPendingLocalSyncRef.current = true;
    latestProfileToSyncRef.current = activeProfile;

    const timer = window.setTimeout(async () => {
      if (!auth.currentUser) {
        hasPendingLocalSyncRef.current = false;
        return;
      }
      const res = await saveAccountProfile(activeProfile, auth.currentUser.uid);
      if (res.ok) {
        lastSyncedSignatureRef.current = sig;
        if (res.profile) {
          lastCloudAckSignatureRef.current = getProfileSyncSignature(res.profile);
        }
        if (res.lastSyncedAt) {
          lastKnownServerSyncAtRef.current = res.lastSyncedAt;
        }
      }
      if (getProfileSyncSignature(latestProfileToSyncRef.current) === sig) {
        hasPendingLocalSyncRef.current = false;
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [firebaseAuthReady, firebaseUid, activeProfile, cloudAuthSessionTick]);

  // Flush pending cloud sync immediately if user switches apps or closes tab
  useEffect(() => {
    const flushPendingSync = () => {
      if (!hasPendingLocalSyncRef.current || !latestProfileToSyncRef.current) return;
      if (!auth.currentUser) return;
      const prof = latestProfileToSyncRef.current;
      hasPendingLocalSyncRef.current = false;
      lastSyncedSignatureRef.current = getProfileSyncSignature(prof);
      void saveAccountProfile(prof, auth.currentUser.uid, { keepalive: true });
    };

    const handleVisibilityHide = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSync();
      }
    };

    window.addEventListener('pagehide', flushPendingSync);
    document.addEventListener('visibilitychange', handleVisibilityHide);
    return () => {
      window.removeEventListener('pagehide', flushPendingSync);
      document.removeEventListener('visibilitychange', handleVisibilityHide);
    };
  }, []);

  // Play a subtle chime once when a brand-new post-publish update arrives within 48 hours
  useEffect(() => {
    if (typeof window === 'undefined' || transitionState?.isOpen) return;
    const latest = nextToastUpdate;
    if (!latest) return;
    const notifiedKey = 'goalbeam_notified_latest_update_id';
    try {
      const alreadyNotified = localStorage.getItem(notifiedKey);
      if (alreadyNotified !== latest.id && !FEATURE_UPDATES.some((u) => u.id === latest.id)) {
        localStorage.setItem(notifiedKey, latest.id);
        playSoftStartupChime();
      }
    } catch {
      // ignore storage errors
    }
  }, [transitionState?.isOpen, nextToastUpdate]);

  // Measure the currently visible GOALBEAM logo center so the radial iris bursts cleanly out of it
  const resolveLogoOrigin = (fallback?: { x: number; y: number }) => {
    if (typeof document !== 'undefined') {
      const candidates = [
        document.getElementById('header-brand-logo-slot'),
        document.getElementById('hero-brand-logo-slot'),
      ];
      for (const el of candidates) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width > 8 && rect.height > 8) {
          return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      }
    }
    if (fallback && (fallback.x > 0 || fallback.y > 0)) return fallback;
    return {
      x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0,
      y: typeof window !== 'undefined' ? window.innerHeight * 0.12 : 0,
    };
  };

  // Smooth ~900ms GPU-composited Radial Eclipse/Dawn Iris Mode Transition anchored to the GOALBEAM logo
  const runOpticalThemeTransition = (
    newTheme: ThemeMode,
    options?: {
      origin?: { x: number; y: number };
      persist?: boolean;
      silent?: boolean;
    }
  ) => {
    const persist = options?.persist ?? true;
    const silent = options?.silent ?? false;
    const currentEffective = trackerState.theme;
    if (newTheme === currentEffective && persist) return;

    clearModeTransitionTimers();
    try {
      activeViewTransitionRef.current?.skipTransition?.();
    } catch {
      // Ignore if previous transition already completed
    }
    activeViewTransitionRef.current = null;

    modeTransitionTokenRef.current += 1;
    const runToken = modeTransitionTokenRef.current;

    const applyStateUpdate = () => {
      if (persist) saveTheme(newTheme);
      else applyThemeToDOM(newTheme);
      setTrackerState((prev) => ({ ...prev, theme: newTheme }));
    };

    if (typeof document === 'undefined') {
      setModeTransition(null);
      applyStateUpdate();
      return;
    }

    if (!silent) {
      playModeSwitchHarmonic(newTheme);
    }

    const origin = resolveLogoOrigin(options?.origin);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxRadius = Math.hypot(
      Math.max(origin.x, vw - origin.x),
      Math.max(origin.y, vh - origin.y)
    );
    const reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    const TOTAL_MS = reducedMotion ? 180 : 900;
    const root = document.documentElement;
    const logoPulseClass = newTheme === 'light' ? 'theme-logo-iris-light' : 'theme-logo-iris-dark';

    root.classList.remove(
      'theme-palette-melt',
      'theme-iris-vt',
      'theme-logo-iris-dark',
      'theme-logo-iris-light'
    );

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        if (modeTransitionTokenRef.current !== runToken) return;
        fn();
      }, delayMs);
      modeTransitionTimersRef.current.push(id);
    };

    const cleanup = () => {
      if (modeTransitionTokenRef.current !== runToken) return;
      activeViewTransitionRef.current = null;
      setModeTransition(null);
      root.classList.remove(
        'theme-iris-vt',
        'theme-palette-melt',
        'theme-logo-iris-dark',
        'theme-logo-iris-light'
      );
    };

    if (!reducedMotion) {
      void root.offsetWidth;
      root.classList.add(logoPulseClass);
    }

    const startVT = (document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready?: Promise<void>;
        finished: Promise<void>;
        skipTransition?: () => void;
      };
    }).startViewTransition;

    if (!reducedMotion && typeof startVT === 'function') {
      root.classList.add('theme-iris-vt');
      try {
        const vt = startVT.call(document, () => {
          flushSync(() => {
            applyStateUpdate();
            setModeTransition({
              key: runToken,
              fromTheme: currentEffective,
              targetTheme: newTheme,
              originX: origin.x,
              originY: origin.y,
              maxRadius,
              durationMs: TOTAL_MS,
            });
          });
        });
        activeViewTransitionRef.current = vt;

        if (vt.ready && typeof vt.ready.then === 'function') {
          vt.ready
            .then(() => {
              if (modeTransitionTokenRef.current !== runToken) return;
              root.animate(
                {
                  clipPath: [
                    `circle(0px at ${origin.x}px ${origin.y}px)`,
                    `circle(${Math.ceil(maxRadius * 1.04)}px at ${origin.x}px ${origin.y}px)`,
                  ],
                },
                {
                  duration: TOTAL_MS,
                  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  pseudoElement: '::view-transition-new(root)',
                  fill: 'forwards',
                } as KeyframeAnimationOptions
              );
            })
            .catch(() => {
              // Ignore if transition skipped
            });
        }

        vt.finished.then(cleanup, cleanup);
        schedule(TOTAL_MS + 220, cleanup);
        return;
      } catch {
        root.classList.remove('theme-iris-vt');
      }
    }

    // Smooth fallback for reduced motion or browsers without View Transitions API
    if (!reducedMotion) {
      setModeTransition({
        key: runToken,
        fromTheme: currentEffective,
        targetTheme: newTheme,
        originX: origin.x,
        originY: origin.y,
        maxRadius,
        durationMs: TOTAL_MS,
      });
      root.classList.add('theme-palette-melt');
    }
    applyStateUpdate();
    schedule(TOTAL_MS + 60, cleanup);
  };

  const handleThemeChange = (newTheme: ThemeMode, origin?: { x: number; y: number }) => {
    runOpticalThemeTransition(newTheme, { origin, persist: true, silent: false });
  };

  // Unified handler for FEATURE_UPDATES drawer & toaster actions
  const executeFeatureUpdateAction = useCallback((entry: FeatureUpdateEntry) => {
    const action = entry.action;
    const pulseTarget = (selector: string) => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const attempt = (triesLeft: number) => {
        const el = document.querySelector<HTMLElement>(selector);
        if (!el) {
          if (triesLeft > 0) {
            window.setTimeout(() => attempt(triesLeft - 1), 160);
          }
          return;
        }
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
        el.classList.remove('feature-update-highlight-pulse');
        void el.offsetWidth;
        el.classList.add('feature-update-highlight-pulse');
        window.setTimeout(() => {
          el.classList.remove('feature-update-highlight-pulse');
        }, 2600);
      };
      window.setTimeout(() => attempt(5), 140);
    };

    switch (action.type) {
      case 'scroll': {
        if (action.screen) setCurrentScreen(action.screen);
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        window.setTimeout(() => {
          const el = document.querySelector<HTMLElement>(action.selector);
          el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
        }, 160);
        break;
      }
      case 'highlight': {
        if (action.screen) setCurrentScreen(action.screen);
        pulseTarget(action.selector);
        break;
      }
      case 'toggle-theme': {
        const next: ThemeMode = trackerState.theme === 'light' ? 'dark' : 'light';
        runOpticalThemeTransition(next, { persist: true, silent: false });
        break;
      }
      case 'open-modal': {
        if (action.modal === 'share') {
          window.dispatchEvent(new CustomEvent('goalbeam:open-share-modal'));
        } else if (action.modal === 'cloud-sync') {
          setSettingsInitialSection('cloud');
          setCurrentScreen('settings');
        } else if (action.modal === 'certificate') {
          setCurrentScreen('dashboard');
        }
        break;
      }
      case 'navigate': {
        if (action.settingsSection === 'cloud' || action.settingsSection === 'goals') {
          setSettingsInitialSection(action.settingsSection);
        }
        setCurrentScreen(action.screen);
        break;
      }
      case 'open-url': {
        const anchor = document.createElement('a');
        anchor.href = action.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        break;
      }
    }
  }, [trackerState.theme]);

  // Font change handler
  const handleFontChange = (newFont: FontMode) => {
    saveFont(newFont);
    setTrackerState((prev) => ({ ...prev, fontFamily: newFont }));
  };

  // Language change handler
  const handleLanguageChange = (newLang: LanguageMode) => {
    saveLanguage(newLang);
    setTrackerState((prev) => ({ ...prev, language: newLang }));
  };

  // Onboarding completion
  const handleOnboardingComplete = (newProfile: Profile) => {
    const signedInUid = auth.currentUser?.uid || getInMemoryAuthToken();
    const resolvedUsername = newProfile.username || getInMemoryAuthUsername() || undefined;
    const finalProfile: Profile =
      signedInUid && resolvedUsername
        ? {
            ...newProfile,
            username: resolvedUsername,
            lastCloudSyncedAt: newProfile.lastCloudSyncedAt || new Date().toISOString(),
          }
        : newProfile;

    if (signedInUid) {
      hasVerifiedCookieSessionRef.current = true;
      hydratedUidRef.current = signedInUid;
      const sig = getProfileSyncSignature(finalProfile);
      lastSyncedSignatureRef.current = sig;
      lastCloudAckSignatureRef.current = sig;
      lastKnownServerSyncAtRef.current = finalProfile.lastCloudSyncedAt || new Date().toISOString();
      hasPendingLocalSyncRef.current = false;
      latestProfileToSyncRef.current = finalProfile;
      void saveAccountProfile(finalProfile, signedInUid).then((res) => {
        if (res.ok && res.profile) {
          lastCloudAckSignatureRef.current = getProfileSyncSignature(res.profile);
        }
      });
    }
    setTrackerState((prev) => {
      const existingIndex = prev.profiles.findIndex((p) => p.id === finalProfile.id);
      let updatedProfiles = [...prev.profiles];
      if (existingIndex >= 0) {
        updatedProfiles[existingIndex] = finalProfile;
      } else {
        updatedProfiles.push(finalProfile);
      }
      return {
        ...prev,
        activeProfileId: finalProfile.id,
        profiles: updatedProfiles,
      };
    });
    setIsUpdatingFormInPlace(false);
    setOnboardingInitialSignIn(false);
    setCurrentScreen('dashboard');
    startEntranceTransition({
      mode: 'onboarding-complete',
      studentName: finalProfile.name,
      targetPercentage: finalProfile.targetPercentage,
      firstPaperDate: finalProfile.firstPaperDate,
      streakDays: finalProfile.streak?.count ?? 0,
      selectedSubjectsCount: (finalProfile.selectedSubjectIds || []).length || 5,
    });
  };

  // Switch profile
  const handleSelectProfile = (profileId: string) => {
    setTrackerState((prev) => ({ ...prev, activeProfileId: profileId }));
  };

  // Add new profile
  const handleNewProfile = () => {
    setOnboardingInitialSignIn(false);
    setCurrentScreen('onboarding');
  };

  // Cloud Account Sync & Cross-Device Restore handlers
  const handleCloudAccountConnected = (
    cloudProfile: Profile,
    authInfo?: { token: string; username: string },
    options?: { navigateToDashboard?: boolean }
  ) => {
    if (authInfo?.token) {
      setInMemoryAuthSession(authInfo.token, authInfo.username);
      hydratedUidRef.current = authInfo.token;
    } else if (auth.currentUser?.uid) {
      hydratedUidRef.current = auth.currentUser.uid;
    }
    hasVerifiedCookieSessionRef.current = true;
    const syncedAt = cloudProfile.lastCloudSyncedAt || new Date().toISOString();
    const mergedProfile: Profile = {
      ...cloudProfile,
      username: authInfo?.username || cloudProfile.username,
      lastCloudSyncedAt: syncedAt,
    };
    const mergedSig = getProfileSyncSignature(mergedProfile);
    lastKnownServerSyncAtRef.current = syncedAt;
    lastSyncedSignatureRef.current = mergedSig;
    lastCloudAckSignatureRef.current = mergedSig;
    hasPendingLocalSyncRef.current = false;
    latestProfileToSyncRef.current = mergedProfile;

    setTrackerState((prev) => {
      const exists = prev.profiles.some((p) => p.id === mergedProfile.id);
      const nextProfiles = exists
        ? prev.profiles.map((p) => (p.id === mergedProfile.id ? mergedProfile : p))
        : [...prev.profiles, mergedProfile];
      return {
        ...prev,
        activeProfileId: mergedProfile.id,
        profiles: nextProfiles,
      };
    });
    setCloudAuthSessionTick((t) => t + 1);
    setIsUpdatingFormInPlace(false);
    setOnboardingInitialSignIn(false);
    if (options?.navigateToDashboard) {
      setCurrentScreen('dashboard');
    }
  };

  const handleCloudAccountLogout = async () => {
    hasVerifiedCookieSessionRef.current = false;
    hydratedUidRef.current = null;
    hasPendingLocalSyncRef.current = false;
    lastSyncedSignatureRef.current = '';
    lastCloudAckSignatureRef.current = '';
    lastKnownServerSyncAtRef.current = '';
    latestProfileToSyncRef.current = null;
    await logoutAccount();
    setCloudAuthSessionTick((t) => t + 1);
  };

  // Reset profile completely back to Step 1 (writing name & choosing all steps)
  const handleResetTracker = () => {
    hasVerifiedCookieSessionRef.current = false;
    hydratedUidRef.current = null;
    hasPendingLocalSyncRef.current = false;
    lastSyncedSignatureRef.current = '';
    lastCloudAckSignatureRef.current = '';
    lastKnownServerSyncAtRef.current = '';
    latestProfileToSyncRef.current = null;
    void logoutAccount();
    setCloudAuthSessionTick((t) => t + 1);
    setOnboardingInitialSignIn(false);
    const freshState = resetTrackerState();
    setResetNonce((n) => n + 1);
    setTrackerState(freshState);
    setIsUpdatingFormInPlace(false);
    setTargetChapterFocus(null);
    setCurrentScreen('onboarding');
    setTransitionState(null);
    setEntrancePhase('ready');
  };

  // Option 3: Logout from this device only (clears local device session & storage while preserving cloud account)
  const handleLogoutThisDeviceOnly = () => {
    const loggedOutUser = activeProfile?.username;
    hasVerifiedCookieSessionRef.current = false;
    hydratedUidRef.current = null;
    hasPendingLocalSyncRef.current = false;
    lastSyncedSignatureRef.current = '';
    lastCloudAckSignatureRef.current = '';
    lastKnownServerSyncAtRef.current = '';
    latestProfileToSyncRef.current = null;
    void logoutAccount();
    setCloudAuthSessionTick((t) => t + 1);
    setOnboardingInitialSignIn(false);
    const freshState = resetTrackerState();
    setResetNonce((n) => n + 1);
    setTrackerState(freshState);
    setIsUpdatingFormInPlace(false);
    setTargetChapterFocus(null);
    setCurrentScreen('onboarding');
    setTransitionState(null);
    setEntrancePhase('ready');
    if (loggedOutUser) {
      setAutoResetNotification(
        `Logged out from this device only. Your Google-synced data (${loggedOutUser}) is safe — sign in with Google anytime on any device.`
      );
    } else {
      setAutoResetNotification(
        'Logged out from this device only.'
      );
    }
  };

  // Reset ONLY study activities in the chapter section (clear in_progress & done stages)
  const handleResetActivities = () => {
    setTrackerState((prev) => {
      const currentActive = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      if (!currentActive) return prev;
      const clearedProfile = resetChapterActivities(currentActive);
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === clearedProfile.id ? clearedProfile : p)),
      };
    });
    setTargetChapterFocus(null);
  };

  // Record qualifying study activity (Chapters started/in-progress/done, Resources PDF opened, Test/Quiz taken)
  const handleRecordQualifyingStudyActivity = () => {
    setTrackerState((prev) => {
      const current = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      if (!current) return prev;
      const updated = updateStreak(current);
      if (
        updated === current &&
        updated.streak?.count === current.streak?.count &&
        updated.streak?.lastActiveDate === current.streak?.lastActiveDate
      ) {
        return prev;
      }
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
      };
    });
  };

  // Update a single stage for a chapter
  const handleUpdateStage = (
    subjectId: string,
    chapterId: string,
    stageKey: StageKey,
    status: StageStatus
  ) => {
    setTrackerState((prev) => {
      const currentActive = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      if (!currentActive) return prev;

      const currentSubProg = currentActive.progress[subjectId] || {};
      const currentChProg = currentSubProg[chapterId] || { stages: {}, completed: false };
      const prevStatus: StageStatus = currentChProg.stages?.[stageKey] || 'none';
      const wasCompleted = Boolean(currentChProg.completed);

      const updatedStages = {
        ...currentChProg.stages,
        [stageKey]: status,
      };

      const activeStages = getStagesForSubject(currentActive, subjectId);
      const doneCount = activeStages.filter((s) => updatedStages[s.key] === 'done').length;
      const isCompleted = activeStages.length > 0 && doneCount === activeStages.length;

      let pointsGained = 0;
      let treesGained = 0;
      if (status === 'done' && prevStatus !== 'done') {
        if (isCompleted && !wasCompleted) {
          pointsGained = 100;
          treesGained = 1;
        } else {
          pointsGained = 25;
        }
      }

      const nextProfile: Profile = {
        ...currentActive,
        focusPoints: (currentActive.focusPoints || 0) + pointsGained,
        treesGrown: (currentActive.treesGrown || 0) + treesGained,
        progress: {
          ...currentActive.progress,
          [subjectId]: {
            ...currentSubProg,
            [chapterId]: {
              ...currentChProg,
              stages: updatedStages,
              completed: isCompleted,
              lastUpdated: new Date().toISOString(),
            },
          },
        },
      };

      // Only marking as in_progress (started/doing) or done (completed) qualifies for daily streak
      const qualifiesForStreak = status === 'in_progress' || status === 'done';
      const updatedProfile = qualifiesForStreak ? updateStreak(nextProfile) : nextProfile;

      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
      };
    });
  };

  // Batch update multiple stages across chapters atomically
  const handleBatchUpdateStages = (
    updates: { subjectId: string; chapterId: string; stageKey: StageKey; status?: StageStatus }[]
  ) => {
    if (!updates.length) return;

    setTrackerState((prev) => {
      const currentActive = prev.profiles.find((p) => p.id === prev.activeProfileId);
      if (!currentActive) return prev;

      // Deep clone current progress
      const newProgress = JSON.parse(JSON.stringify(currentActive.progress || {}));
      let pointsGained = 0;
      let newlyCompletedChapters = 0;

      const distinctChapters = new Set<string>();
      const hasQualifyingStatus = updates.some(
        (u) => (u.status || 'done') === 'done' || u.status === 'in_progress'
      );

      updates.forEach(({ subjectId, chapterId, stageKey, status = 'done' }) => {
        if (!newProgress[subjectId]) newProgress[subjectId] = {};
        if (!newProgress[subjectId][chapterId]) {
          newProgress[subjectId][chapterId] = { stages: {}, completed: false };
        }
        if (!newProgress[subjectId][chapterId].stages) {
          newProgress[subjectId][chapterId].stages = {};
        }

        const prevStatus = newProgress[subjectId][chapterId].stages[stageKey];
        if (prevStatus !== status) {
          if (status === 'done' && prevStatus !== 'done') {
            pointsGained += 25;
          }
          newProgress[subjectId][chapterId].stages[stageKey] = status;
          newProgress[subjectId][chapterId].lastUpdated = new Date().toISOString();
        }

        distinctChapters.add(`${subjectId}:::${chapterId}`);
      });

      // Check each affected chapter for 100% completion against its own subject's stages
      distinctChapters.forEach((key) => {
        const [subId, chId] = key.split(':::');
        const chProg = newProgress[subId]?.[chId];
        if (chProg) {
          const subjectStages = getStagesForSubject(currentActive, subId);
          const wasCompleted = !!chProg.completed;
          const isNowCompleted =
            subjectStages.length > 0 &&
            subjectStages.every((st) => chProg.stages?.[st.key] === 'done');
          chProg.completed = isNowCompleted;
          if (isNowCompleted && !wasCompleted) {
            newlyCompletedChapters += 1;
            pointsGained += 100;
          }
        }
      });

      const nextProfile: Profile = {
        ...currentActive,
        progress: newProgress,
        focusPoints: (currentActive.focusPoints || 0) + pointsGained,
        treesGrown: (currentActive.treesGrown || 0) + newlyCompletedChapters,
      };

      const updatedProfile = hasQualifyingStatus ? updateStreak(nextProfile) : nextProfile;

      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
      };
    });
  };

  // Mark all selected stages of a chapter as done
  const handleMarkChapterAllDone = (subjectId: string, chapterId: string) => {
    setTrackerState((prev) => {
      const currentActive = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      if (!currentActive) return prev;

      const currentSubProg = currentActive.progress[subjectId] || {};
      const currentChProg = currentSubProg[chapterId] || { stages: {}, completed: false };
      const wasCompleted = Boolean(currentChProg.completed);

      const activeStages = getStagesForSubject(currentActive, subjectId);
      const doneStages: any = { ...(currentChProg.stages || {}) };
      activeStages.forEach((s) => {
        doneStages[s.key] = 'done';
      });

      const updatedProfile = updateStreak({
        ...currentActive,
        focusPoints: (currentActive.focusPoints || 0) + (wasCompleted ? 0 : 100),
        treesGrown: (currentActive.treesGrown || 0) + (wasCompleted ? 0 : 1),
        progress: {
          ...currentActive.progress,
          [subjectId]: {
            ...currentSubProg,
            [chapterId]: {
              ...currentChProg,
              stages: doneStages,
              completed: true,
              lastUpdated: new Date().toISOString(),
            },
          },
        },
      });

      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
      };
    });
  };

  // Update chapter personal notes
  const handleUpdateChapterNotes = (subjectId: string, chapterId: string, notes: string) => {
    if (!activeProfile) return;

    const currentSubProg = activeProfile.progress[subjectId] || {};
    const currentChProg = currentSubProg[chapterId] || { stages: {} };

    const updatedProfile: Profile = {
      ...activeProfile,
      progress: {
        ...activeProfile.progress,
        [subjectId]: {
          ...currentSubProg,
          [chapterId]: {
            ...currentChProg,
            notes,
          },
        },
      },
    };

    setTrackerState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
    }));
  };

  const handleUpdateSelectedSubjects = (newSubjectIds: string[]) => {
    setTrackerState((prev) => {
      const currentActive = prev.profiles.find((p) => p.id === prev.activeProfileId);
      if (!currentActive) return prev;
      const updatedProfile: Profile = {
        ...currentActive,
        selectedSubjectIds: newSubjectIds,
      };
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
      };
    });
    if (selectedSubjectId !== 'all' && !newSubjectIds.includes(selectedSubjectId)) {
      setSelectedSubjectId('all');
    }
  };

  const handleUpdateProfile = (updatedProfile: Profile) => {
    setTrackerState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
    }));
    if (
      Array.isArray(updatedProfile.selectedSubjectIds) &&
      selectedSubjectId !== 'all' &&
      !updatedProfile.selectedSubjectIds.includes(selectedSubjectId)
    ) {
      setSelectedSubjectId('all');
    }
  };

  const handleUpdatePomodoroMinutes = (minutes: number) => {
    if (!activeProfile) return;
    handleUpdateProfile({
      ...activeProfile,
      pomodoroMinutes: minutes,
    });
  };

  const isLockedViewportScreen = currentScreen === 'onboarding';

  return (
    <div
      data-entrance-phase={entrancePhase}
      data-entrance-target={landingTarget}
      className="relative h-dvh w-full max-w-full overflow-hidden flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)] antialiased selection:bg-cyan-500 selection:text-black"
    >
      {/* Top Radial Ambient Glow Backdrop (smooth opacity cross-fade between Dusk and Pearl) */}
      <div className="app-ambient-backdrop" aria-hidden="true">
        <div className="ambient-glow-layer ambient-glow-dark" />
        <div className="ambient-glow-layer ambient-glow-light" />
      </div>

      {/* Fixed Full-Viewport Falling Snowflakes Overlay (lazy-loaded & auto-expires 2026-12-31T00:00:00Z) */}
      {LazyFallingSnowCanvas && isFallingSnowActive && (
        <Suspense fallback={null}>
          <LazyFallingSnowCanvas />
        </Suspense>
      )}

      {/* Logo-Anchored Radial Eclipse/Dawn Iris Mode Transition Overlay */}
      <ThemeTransitionOverlay transition={modeTransition} />

      {/* Crawlable Semantic SEO Directory & Internal Anchor Links */}
      <SEOContent onNavigate={setCurrentScreen} />

      {/* Permanently Pinned Top Header */}
      <Header
        currentTheme={trackerState.theme}
        onThemeChange={handleThemeChange}
        onResetTracker={handleResetTracker}
        onBrandClick={() => {
          setCurrentScreen('dashboard');
          resetScrollToTop();
        }}
        onOpenUpdateHistory={() => {
          refreshLiveUpdates();
          setIsUpdateHistoryOpen(true);
        }}
        unreadUpdatesCount={unreadFeatureUpdatesCount}
        currentLanguage={trackerState.language || 'en'}
        onLanguageChange={handleLanguageChange}
      />

      {/* 5-Day Post-Exam Auto-Reset & Academic Year Rollover Toast Banner */}
      {autoResetNotification && (
        <div className="entrance-reveal-node entrance-delay-1 shrink-0 w-full bg-[var(--bg-card)] border-b border-[var(--border-color)] text-[var(--text-primary)] px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2.5 max-w-5xl min-w-0">
            <IconFrame icon={PartyPopper} size="sm" tone="emerald" />
            <span className="font-semibold text-[var(--text-primary)] break-words">{autoResetNotification}</span>
          </div>
          <button
            type="button"
            onClick={() => setAutoResetNotification(null)}
            className="min-h-[36px] px-3 py-1.5 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-xl hover:opacity-90 text-xs font-bold shrink-0 cursor-pointer inline-flex items-center gap-1"
          >
            <span>Got it</span>
            <Check className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* Main Screen Content: Zero whole-screen scroll on Onboarding; full section scroll on Chapters & other tabs while Header stays permanently pinned */}
      <main
        id="app-main-scroll"
        ref={mainScrollRef}
        className={`${
          currentScreen !== 'dashboard' ? 'entrance-reveal-node entrance-delay-2 ' : ''
        }${
          currentScreen === 'onboarding'
            ? 'relative flex-1 min-h-0 w-full max-w-4xl mx-auto px-2 sm:px-6 pt-2 pb-6 sm:py-3 overflow-y-auto overflow-x-clip flex flex-col items-center justify-start sm:justify-center'
            : 'relative flex-1 min-h-0 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 sm:pt-6 pb-24 sm:pb-28 overflow-y-auto overflow-x-clip'
        }`}
      >
        <Suspense
          fallback={
            <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)] animate-in fade-in duration-200">
              <div className="w-7 h-7 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
              <span className="text-xs font-medium tracking-wide">Loading workspace...</span>
            </div>
          }
        >
        <div key={currentScreen} className="screen-stage-enter w-full min-w-0">
        {(() => {
          const pageProfile = activeProfile || GUEST_PREVIEW_PROFILE;
          const isIncompleteProfile = !activeProfile;
          const goCompleteProfile = () => {
            setOnboardingInitialSignIn(false);
            setCurrentScreen('onboarding');
          };

          if (currentScreen === 'onboarding') {
            return (
              <Onboarding
                key={activeProfile ? `profile-${activeProfile.id}` : `onboarding-fresh-${trackerState.profiles.length}-${resetNonce}-${onboardingInitialSignIn ? 'signin' : 'setup'}`}
                onComplete={handleOnboardingComplete}
                onSkipToExplore={() => {
                  setIsUpdatingFormInPlace(false);
                  setOnboardingInitialSignIn(false);
                  setCurrentScreen('dashboard');
                }}
                initialSignInMode={onboardingInitialSignIn}
                existingProfile={activeProfile}
                preserveProgress={isUpdatingFormInPlace}
                currentLanguage={trackerState.language || 'en'}
                onLanguageChange={handleLanguageChange}
                onRestoreCloudProfile={(cloudProfile, authInfo) =>
                  handleCloudAccountConnected(cloudProfile, authInfo, { navigateToDashboard: true })
                }
              />
            );
          }

          if (currentScreen === 'dashboard') {
            return (
              <Dashboard
                profile={pageProfile}
                isIncompleteProfile={isIncompleteProfile}
                onNavigate={(screen) => {
                  if (screen === 'onboarding') setOnboardingInitialSignIn(false);
                  setCurrentScreen(screen);
                }}
                onOpenSignIn={() => {
                  setOnboardingInitialSignIn(true);
                  setCurrentScreen('onboarding');
                }}
                onSelectSubject={(subId) => {
                  setSelectedSubjectId(subId);
                  setCurrentScreen('chapters');
                }}
                onNavigateToChapterTarget={handleNavigateToChapterTarget}
                onNavigateToResources={(subId) => {
                  setResourcesSubjectFilter(subId);
                  setResourcesCategoryFilter('all');
                  setResourcesSearchQuery('');
                  setCurrentScreen('resources');
                }}
                onQuickMarkStageDone={(subId, chId, stg) => {
                  handleUpdateStage(subId, chId, stg, 'done');
                }}
                onUpdateProfile={handleUpdateProfile}
                forceTargetsTabNonce={forceTargetsTabNonce}
                language={trackerState.language || 'en'}
              />
            );
          }

          if (currentScreen === 'chapters') {
            return (
              <ChaptersView
                profile={pageProfile}
                selectedSubjectId={selectedSubjectId}
                targetChapterFocus={targetChapterFocus}
                onSelectSubject={setSelectedSubjectId}
                onUpdateStage={handleUpdateStage}
                onMarkChapterAllDone={handleMarkChapterAllDone}
                onUpdateChapterNotes={handleUpdateChapterNotes}
                onNavigateToResources={(subId: string, cat: ResourceCategory | 'all', chapterName: string) => {
                  setResourcesSubjectFilter(subId);
                  setResourcesCategoryFilter(cat);
                  setResourcesSearchQuery(chapterName);
                  setCurrentScreen('resources');
                }}
                onNavigateToPractice={handleNavigateToPractice}
                onUpdateSelectedSubjects={handleUpdateSelectedSubjects}
                onUpdateProfile={handleUpdateProfile}
                onBatchUpdateStages={handleBatchUpdateStages}
                isIncompleteProfile={isIncompleteProfile}
                onCompleteProfile={goCompleteProfile}
                language={trackerState.language || 'en'}
              />
            );
          }

          if (currentScreen === 'practice') {
            return (
              <PracticeView
                profile={pageProfile}
                isGuestPreview={isIncompleteProfile}
                onUpdateProfile={handleUpdateProfile}
                initialTab={practiceInitialTab}
                initialSubjectId={practiceInitialSubjectId}
                initialChapterId={practiceInitialChapterId}
                initialMcqSource={practiceMcqSource}
                initialPresetStamp={practicePresetStamp}
                onNavigateToChapter={(subId, chId) => handleNavigateToChapterTarget(subId, chId)}
                language={trackerState.language || 'en'}
              />
            );
          }

          if (currentScreen === 'planner') {
            const view = (
              <PlannerView
                profile={pageProfile}
                isGuestPreview={isIncompleteProfile}
                onUpdateProfile={handleUpdateProfile}
                onNavigate={setCurrentScreen}
                onOpenSubjectChapters={(subId) => {
                  setSelectedSubjectId(subId);
                  setCurrentScreen('chapters');
                }}
                language={trackerState.language || 'en'}
              />
            );
            return isIncompleteProfile ? (
              <LockedFeatureOverlay
                variant="screen"
                featureLabel="Smart Exam Planner"
                onCompleteProfile={goCompleteProfile}
              >
                {view}
              </LockedFeatureOverlay>
            ) : (
              view
            );
          }

          if (currentScreen === 'insights') {
            return (
              <InsightsView
                profile={pageProfile}
                onNavigateToSubject={(subId) => {
                  setSelectedSubjectId(subId);
                  setCurrentScreen('chapters');
                }}
                isIncompleteProfile={isIncompleteProfile}
                onCompleteProfile={goCompleteProfile}
                language={trackerState.language || 'en'}
              />
            );
          }

          if (currentScreen === 'resources') {
            return (
              <ResourcesView
                profile={pageProfile}
                onUpdateProfile={handleUpdateProfile}
                onRecordStudyActivity={handleRecordQualifyingStudyActivity}
                onOpenPractice={handleNavigateToPractice}
                initialSubjectFilter={resourcesSubjectFilter}
                initialCategoryFilter={resourcesCategoryFilter}
                initialSearchQuery={resourcesSearchQuery}
                enrolledSubjectIds={pageProfile.selectedSubjectIds}
                isIncompleteProfile={isIncompleteProfile}
                onCompleteProfile={goCompleteProfile}
                language={trackerState.language || 'en'}
              />
            );
          }

          if (currentScreen === 'settings') {
            return (
              <SettingsView
                profile={pageProfile}
                profiles={trackerState.profiles}
                onSelectProfile={handleSelectProfile}
                onNewProfile={handleNewProfile}
                currentFont={trackerState.fontFamily || 'sans'}
                onFontChange={handleFontChange}
                currentLanguage={trackerState.language || 'en'}
                onLanguageChange={handleLanguageChange}
                onResetTracker={handleResetTracker}
                onLogoutThisDeviceOnly={handleLogoutThisDeviceOnly}
                onResetActivities={handleResetActivities}
                onSimulateAutoReset={handleSimulateAutoReset}
                onUpdateSelectedSubjects={handleUpdateSelectedSubjects}
                onUpdateProfile={handleUpdateProfile}
                onUpdatePomodoroMinutes={handleUpdatePomodoroMinutes}
                trackerState={trackerState}
                onOpenSubjectChapters={(subId) => {
                  setSelectedSubjectId(subId);
                  setCurrentScreen('chapters');
                }}
                isIncompleteProfile={isIncompleteProfile}
                onCompleteProfile={goCompleteProfile}
                onCloudAccountConnected={(cloudProfile, authInfo) =>
                  handleCloudAccountConnected(cloudProfile, authInfo, { navigateToDashboard: false })
                }
                onCloudAccountLogout={handleCloudAccountLogout}
                cloudAuthSessionTick={cloudAuthSessionTick}
                isCloudSessionVerified={hasVerifiedCookieSessionRef.current}
                initialOpenSection={settingsInitialSection}
                onTriggerLaunchTransition={() => {
                  const prof = activeProfile || GUEST_PREVIEW_PROFILE;
                  setCurrentScreen('dashboard');
                  resetScrollToTop();
                  startEntranceTransition({
                    mode: 'welcome-launch',
                    studentName: prof.name,
                    targetPercentage: prof.targetPercentage,
                    firstPaperDate: prof.firstPaperDate,
                    streakDays: prof.streak?.count ?? 0,
                    selectedSubjectsCount: (prof.selectedSubjectIds || []).length || 5,
                    force: true,
                  });
                }}
              />
            );
          }

          return null;
        })()}
        </div>
        </Suspense>

        {/* Website Footer (hidden during zero-scroll entry & chapter selection screens) */}
        {!isLockedViewportScreen && (
          <footer className="entrance-reveal-node entrance-delay-4 mt-10 pt-6 pb-5 border-t border-[var(--border-color)] flex flex-col items-center justify-center text-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="creator-signature inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs sm:text-sm">
                <span className="creator-prefix">Made with</span>
                <BlinkingHeart />
                <span className="creator-author text-base sm:text-lg leading-none">by Shahid Shaikh</span>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] font-medium flex items-center justify-center gap-1.5 flex-wrap">
              <span className="brand-wordmark text-xs">GOALBEAM</span>
              <span aria-hidden="true">·</span>
              <span>Strictly CBSE Class 10 Course &amp; Syllabus Mastery Tracker</span>
            </p>
            <div className="flex items-center justify-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)] flex-wrap">
              <button
                type="button"
                onClick={() => setActiveLegalModal('about')}
                className="min-h-[36px] px-1.5 hover:text-[var(--accent-primary)] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                About Us
              </button>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <button
                type="button"
                onClick={() => setActiveLegalModal('privacy')}
                className="min-h-[36px] px-1.5 hover:text-[var(--accent-primary)] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <button
                type="button"
                onClick={() => setActiveLegalModal('disclaimer')}
                className="min-h-[36px] px-1.5 hover:text-[var(--accent-primary)] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                Disclaimer
              </button>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <a
                href="https://forms.gle/eewfQ26Tv169FLrQ9"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-1.5 inline-flex items-center hover:text-[var(--accent-primary)] underline-offset-4 hover:underline cursor-pointer transition-colors"
              >
                Feedback &amp; Contact Us
              </a>
            </div>
          </footer>
        )}
      </main>

      {/* Luminous Entrance & Exit Horizon Gate right above Bottom Navigation */}
      {currentScreen !== 'onboarding' && (
        <div
          id="app-scroll-gate"
          aria-hidden="true"
          className="entrance-reveal-node entrance-delay-3 scroll-horizon-gate"
        />
      )}

      {/* Offline Status Indicator */}
      {entrancePhase === 'ready' && <OfflineIndicator />}

      {/* Bottom Navigation visible across Dashboard & all workspaces */}
      {currentScreen !== 'onboarding' && (
        <BottomNav
          currentScreen={currentScreen}
          onNavigate={(screen) => {
            if (screen === currentScreen) {
              resetScrollToTop();
            } else {
              setCurrentScreen(screen);
            }
          }}
          language={trackerState.language || 'en'}
        />
      )}

      {/* Full-Screen Launch & Entry Portal Transition */}
      {transitionState && transitionState.isOpen && (
        <LaunchPortalTransition
          mode={transitionState.mode}
          studentName={transitionState.studentName}
          targetPercentage={transitionState.targetPercentage}
          firstPaperDate={transitionState.firstPaperDate}
          streakDays={transitionState.streakDays}
          selectedSubjectsCount={transitionState.selectedSubjectsCount}
          forcePlay={Boolean(transitionState.force)}
          onBeforeMeasure={resetScrollToTop}
          onGlideStart={(targetKind) => {
            setLandingTarget(targetKind);
            setEntrancePhase('gliding');
          }}
          onComplete={(targetKind) => {
            flushSync(() => {
              setLandingTarget(targetKind);
              setEntrancePhase('revealing');
            });
            window.requestAnimationFrame(() => {
              setTransitionState(null);
            });
            if (entranceRevealTimerRef.current) {
              window.clearTimeout(entranceRevealTimerRef.current);
            }
            entranceRevealTimerRef.current = window.setTimeout(() => {
              setEntrancePhase('ready');
              entranceRevealTimerRef.current = null;
            }, 640);
          }}
        />
      )}

      {/* Trust, Privacy & Disclaimer Modal */}
      {activeLegalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setActiveLegalModal(null)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-[var(--bg-card)] border-t sm:border border-[var(--border-color)] p-5 sm:p-6 space-y-3 text-left max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center -mt-1 pb-1">
              <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
              <h3 className="text-base font-bold text-[var(--text-primary)] tracking-tight">
                {activeLegalModal === 'about'
                  ? <>About <span className="brand-wordmark">GOALBEAM</span> ⚡ — CBSE Class 10 Course Matrix</>
                  : activeLegalModal === 'privacy'
                  ? <>Privacy Policy — <span className="brand-wordmark">GOALBEAM</span> Class 10 Course Tracker</>
                  : 'Educational Disclaimer'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Close</span>
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
            {activeLegalModal === 'about' && (
              <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  <strong className="brand-wordmark">GOALBEAM</strong> <span className="text-[var(--accent-primary)]">⚡</span> (<em>Goal + Beam</em>) is a free, student-first CBSE Class 10 Board Course &amp; syllabus tracker, in-app revision vault, Digraj SST test prep hub, and exam date-sheet planner created by <strong className="text-[var(--accent-primary)]">Shahid Shaikh</strong>.
                </p>
                <p>
                  It organizes 54 official CBSE Class 10 course subjects, in-app NCERT/SQP/PYQ readers, visual SST map atlases, English/Hindi/Urdu study mediums, and daily consistency streaks in one distraction-free workspace.
                </p>
              </div>
            )}
            {activeLegalModal === 'privacy' && (
              <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  <strong className="text-[var(--text-primary)]">Local-First &amp; Optional Google Cloud Sync:</strong> Your study profiles, chapter progress, revision notes, and exam date-sheet stay saved locally inside your browser storage unless you connect your Google account to sync live across devices.
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">No Hidden Tracking:</strong> We do not sell personal student data. Your progress stays private in your browser unless you opt into Google Cloud Sync.
                </p>
              </div>
            )}
            {activeLegalModal === 'disclaimer' && (
              <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  <span className="brand-wordmark font-extrabold">GOALBEAM</span> is an independent educational study companion and is <strong className="text-[var(--text-primary)]">not officially affiliated with CBSE or NCERT</strong>.
                </p>
                <p>
                  All sample papers, marking schemes, textbooks, and map references are organized directly inside Goalbeam for fast, distraction-free student revision without external redirects. Always verify final board exam dates with your school admit card.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Right "What's New" Feature Dispatch Toaster (major separate, minor grouped) */}
      <WhatsNewToaster
        payload={nextToastPayload}
        isPageReady={entrancePhase === 'ready' && !transitionState?.isOpen}
        isSuppressed={
          isUpdateHistoryOpen ||
          Boolean(activeLegalModal) ||
          Boolean(modeTransition) ||
          currentScreen === 'onboarding'
        }
        onDismissIds={(ids) => {
          markManyFeatureUpdatesRead(ids);
        }}
        onRemindLaterIds={(ids) => {
          snoozeManyFeatureUpdates(ids);
        }}
        onTryEntry={(entry) => {
          markFeatureUpdateRead(entry.id);
          executeFeatureUpdateAction(entry);
        }}
        onOpenHistory={(ids) => {
          markManyFeatureUpdatesRead(ids);
          refreshLiveUpdates();
          setIsUpdateHistoryOpen(true);
        }}
      />

      {/* Right Slide-Over Update History Drawer (synced with FEATURE_UPDATES) */}
      <UpdateHistoryDrawer
        isOpen={isUpdateHistoryOpen}
        updates={featureHistoryUpdates}
        dismissedSet={dismissedFeatureUpdateIds}
        unreadCount={unreadFeatureUpdatesCount}
        onClose={() => setIsUpdateHistoryOpen(false)}
        onTryUpdate={(entry) => {
          markFeatureUpdateRead(entry.id);
          setIsUpdateHistoryOpen(false);
          executeFeatureUpdateAction(entry);
        }}
        onMarkAllRead={() => {
          markAllFeatureUpdatesRead();
        }}
      />
    </div>
  );
}
