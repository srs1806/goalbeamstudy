import type { ActiveScreen } from '../types/tracker';

// On-demand memoized page loaders so each section downloads only when clicked.
// Failed dynamic imports reset their cached promise and retry once cleanly on flaky mobile networks.

function loadWithRetry<T>(factory: () => Promise<T>, setCache: (p: Promise<T> | null) => void): Promise<T> {
  const promise = factory().catch(async (firstErr) => {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return factory().catch((secondErr) => {
      setCache(null);
      throw secondErr ?? firstErr;
    });
  });
  setCache(promise);
  return promise;
}

let onboardingPromise: Promise<typeof import('../components/Onboarding')> | null = null;
let chaptersPromise: Promise<typeof import('../components/ChaptersView')> | null = null;
let practicePromise: Promise<typeof import('../components/PracticeView')> | null = null;
let plannerPromise: Promise<typeof import('../components/PlannerView')> | null = null;
let insightsPromise: Promise<typeof import('../components/InsightsView')> | null = null;
let resourcesPromise: Promise<typeof import('../components/ResourcesView')> | null = null;
let focusPromise: Promise<typeof import('../components/FocusTimerView')> | null = null;
let settingsPromise: Promise<typeof import('../components/SettingsView')> | null = null;
let auraAIPromise: Promise<typeof import('../components/AuraAIStudio')> | null = null;

export const loadOnboarding = () =>
  onboardingPromise ??
  loadWithRetry(() => import('../components/Onboarding'), (p) => {
    onboardingPromise = p;
  });

export const loadChaptersView = () =>
  chaptersPromise ??
  loadWithRetry(() => import('../components/ChaptersView'), (p) => {
    chaptersPromise = p;
  });

export const loadPracticeView = () =>
  practicePromise ??
  loadWithRetry(() => import('../components/PracticeView'), (p) => {
    practicePromise = p;
  });

export const loadPlannerView = () =>
  plannerPromise ??
  loadWithRetry(() => import('../components/PlannerView'), (p) => {
    plannerPromise = p;
  });

export const loadInsightsView = () =>
  insightsPromise ??
  loadWithRetry(() => import('../components/InsightsView'), (p) => {
    insightsPromise = p;
  });

export const loadResourcesView = () =>
  resourcesPromise ??
  loadWithRetry(() => import('../components/ResourcesView'), (p) => {
    resourcesPromise = p;
  });

export const loadFocusTimerView = () =>
  focusPromise ??
  loadWithRetry(() => import('../components/FocusTimerView'), (p) => {
    focusPromise = p;
  });

export const loadSettingsView = () =>
  settingsPromise ??
  loadWithRetry(() => import('../components/SettingsView'), (p) => {
    settingsPromise = p;
  });

export const loadAuraAIStudio = () =>
  auraAIPromise ??
  loadWithRetry(() => import('../components/AuraAIStudio'), (p) => {
    auraAIPromise = p;
  });

export function preloadScreenChunk(screen: ActiveScreen): Promise<unknown> {
  switch (screen) {
    case 'onboarding':
      return loadOnboarding().catch(() => {});
    case 'chapters':
      return loadChaptersView().catch(() => {});
    case 'practice':
      return loadPracticeView().catch(() => {});
    case 'planner':
      return loadPlannerView().catch(() => {});
    case 'insights':
      return loadInsightsView().catch(() => {});
    case 'resources':
      return loadResourcesView().catch(() => {});
    case 'focus':
      return loadFocusTimerView().catch(() => {});
    case 'settings':
      return loadSettingsView().catch(() => {});
    case 'aura-ai':
      return loadAuraAIStudio().catch(() => {});
    case 'dashboard':
    default:
      return Promise.resolve();
  }
}

