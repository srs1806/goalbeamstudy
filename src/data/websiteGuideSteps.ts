/**
 * STANDING SYNC RULE (See /AGENTS.md):
 * Website Guide steps, voice narrations, and spotlight targets are driven directly from
 * `SITE_CATALOG.sections` in `src/data/siteManifest.ts` (`src/data/siteCatalog.json`).
 * Adding, editing, or removing a section/feature in `siteCatalog.json` automatically
 * updates this interactive tour with zero stale hardcoded steps.
 */
import { ActiveScreen, ThemeMode } from '../types/tracker';
import {
  GuideVoiceLanguage,
  enqueueGuideAudioPrefetch,
} from '../utils/guideTtsClient';
import { SITE_CATALOG, SiteSectionDefinition } from './siteManifest';

export interface GuideDemoActions {
  setExtrasExpanded: (expanded: boolean) => void;
  previewTheme: (theme: ThemeMode) => void;
  restoreTheme: () => void;
}

export interface GuideStepDefinition {
  id: string;
  screen: ActiveScreen;
  targetSelector: string;
  minStayMs: number;
  isFinale?: boolean;
  title: Record<GuideVoiceLanguage, string>;
  pointerLabel: Record<GuideVoiceLanguage, string>;
  getNarration: (lang: GuideVoiceLanguage, viewerName: string | null) => string;
  /**
   * Synchronized live demo callback driven directly from real audio playback progress (0..1).
   * Ensures every visual action (theme toggle, Extras Vault expand, etc.) happens simultaneously
   * with the exact phrase being spoken—never early, never late, and never drifting on pause.
   */
  syncDemoProgress?: (
    actions: GuideDemoActions,
    progress01: number,
    fired: Set<string>
  ) => void;
}

const GENERIC_PLACEHOLDER_NAMES = new Set([
  '',
  'scholar',
  'class 10 scholar',
  'student',
  'guest',
  'user',
  'guest scholar',
  'edit profile',
]);

/**
 * Safely extracts the logged-in/active scholar display name or username for greeting.
 * Never reads or returns passwords, PINs, or authentication tokens.
 */
export function resolveGuideViewerName(profile?: {
  id?: string;
  name?: string;
  username?: string;
} | null): string | null {
  const candidates: Array<string | undefined | null> = [];

  if (profile && profile.id !== 'guest-preview') {
    candidates.push(profile.name, profile.username);
  }

  try {
    if (typeof localStorage !== 'undefined') {
      candidates.push(localStorage.getItem('zenith_student_name'));
    }
  } catch {
    // ignore storage errors
  }

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const cleaned = raw.replace(/[@<>/{}[\]\\]/g, '').trim();
    if (!cleaned || cleaned.length < 2) continue;
    if (GENERIC_PLACEHOLDER_NAMES.has(cleaned.toLowerCase())) continue;
    return cleaned.slice(0, 28);
  }

  return null;
}

function attachSectionSyncDemo(
  demoType: SiteSectionDefinition['demoType']
): GuideStepDefinition['syncDemoProgress'] | undefined {
  if (demoType === 'themes') {
    return (actions, progress01, fired) => {
      if (progress01 >= 0.14 && !fired.has('pearl')) {
        fired.add('pearl');
        actions.previewTheme('light');
      }
      if (progress01 >= 0.42 && !fired.has('dusk')) {
        fired.add('dusk');
        actions.previewTheme('dark');
      }
      if (progress01 >= 0.7 && !fired.has('restore')) {
        fired.add('restore');
        actions.restoreTheme();
      }
    };
  }
  if (demoType === 'extras') {
    return (actions, progress01, fired) => {
      if (progress01 >= 0.08 && !fired.has('open')) {
        fired.add('open');
        actions.setExtrasExpanded(true);
      }
      if (progress01 >= 0.9 && !fired.has('close')) {
        fired.add('close');
        actions.setExtrasExpanded(false);
      }
    };
  }
  return undefined;
}

export const WEBSITE_GUIDE_STEPS: GuideStepDefinition[] = SITE_CATALOG.sections.map(
  (section, index) => {
    const isFirst = index === 0;
    const isLast = Boolean(section.isFinale);

    return {
      id: section.id,
      screen: section.screen,
      targetSelector: section.targetSelector,
      minStayMs: section.minStayMs,
      isFinale: section.isFinale,
      title: section.title,
      pointerLabel: section.spotlightLabel,
      getNarration: (lang, viewerName) => {
        const base = section.narrations[lang] || section.narrations.en;

        if (isFirst) {
          if (lang === 'hi') {
            const greet = viewerName
              ? `स्वागत है ${viewerName}!`
              : `नमस्ते दोस्त, ${SITE_CATALOG.shortName} में स्वागत है!`;
            return `${greet} ${base}`;
          }
          if (lang === 'hinglish') {
            const greet = viewerName
              ? `Hey ${viewerName}, welcome!`
              : `Hello dost, ${SITE_CATALOG.shortName} mein swagat hai!`;
            return `${greet} ${base}`;
          }
          const greet = viewerName
            ? `Hey ${viewerName}, welcome to ${SITE_CATALOG.shortName}!`
            : `Hey there, welcome to ${SITE_CATALOG.shortName}!`;
          return `${greet} ${base}`;
        }

        if (isLast && viewerName) {
          if (lang === 'hi') return `${viewerName}, ${base}`;
          if (lang === 'hinglish') return `${viewerName}, ${base}`;
          return `${viewerName}, ${base}`;
        }

        return base;
      },
      syncDemoProgress: attachSectionSyncDemo(section.demoType),
    };
  }
);

/**
 * Warms Website Guide audio during app startup / logo entrance transition so clicking
 * Website Guide starts immediately without waiting on AI voice generation.
 * Priority:
 *  0 -> Opening step in preferred language
 *  1 -> Opening step in the other two languages (instant start no matter what user picks)
 *  2+ -> Remaining steps in preferred language
 */
export function preloadGuideAudioDuringEntrance(
  preferredLang: GuideVoiceLanguage,
  viewerName: string | null
): void {
  const firstStep = WEBSITE_GUIDE_STEPS[0];
  if (!firstStep) return;

  enqueueGuideAudioPrefetch(
    preferredLang,
    firstStep.id,
    firstStep.getNarration(preferredLang, viewerName),
    0
  );

  const allLangs: GuideVoiceLanguage[] = ['en', 'hi', 'hinglish'];
  for (const lang of allLangs) {
    if (lang === preferredLang) continue;
    enqueueGuideAudioPrefetch(
      lang,
      firstStep.id,
      firstStep.getNarration(lang, viewerName),
      1
    );
  }

  for (let i = 1; i < WEBSITE_GUIDE_STEPS.length; i++) {
    const step = WEBSITE_GUIDE_STEPS[i];
    if (!step) continue;
    enqueueGuideAudioPrefetch(
      preferredLang,
      step.id,
      step.getNarration(preferredLang, viewerName),
      10 + i
    );
  }
}

/**
 * Promotes the remaining steps for the language the user actually selected.
 */
export function prioritizeGuideLanguageAudio(
  activeLang: GuideVoiceLanguage,
  viewerName: string | null,
  fromStepIndex = 0
): void {
  for (let i = Math.max(0, fromStepIndex); i < WEBSITE_GUIDE_STEPS.length; i++) {
    const step = WEBSITE_GUIDE_STEPS[i];
    if (!step) continue;
    enqueueGuideAudioPrefetch(
      activeLang,
      step.id,
      step.getNarration(activeLang, viewerName),
      i - fromStepIndex
    );
  }
}
