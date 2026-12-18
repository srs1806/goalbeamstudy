/**
 * STANDING SYNC RULE (See /AGENTS.md):
 * Website Guide steps, voice narrations, and spotlight targets are driven directly from
 * `SITE_CATALOG.sections` in `src/data/siteManifest.ts` (`src/data/siteCatalog.json`).
 * Adding, editing, or removing a section/feature in `siteCatalog.json` automatically
 * updates this interactive tour with zero stale hardcoded steps.
 */
import { ActiveScreen, ThemeMode } from '../types/tracker';
import { GuideVoiceLanguage } from '../utils/guideTtsClient';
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
  runDemo?: (actions: GuideDemoActions, durationMs: number) => (() => void) | void;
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

function attachSectionDemo(
  demoType: SiteSectionDefinition['demoType']
): GuideStepDefinition['runDemo'] | undefined {
  if (demoType === 'themes') {
    return (actions, durationMs) => {
      const dur = Math.max(3600, durationMs || 5200);
      const t1 = window.setTimeout(() => actions.previewTheme('light'), Math.round(dur * 0.18));
      const t2 = window.setTimeout(() => actions.previewTheme('gold'), Math.round(dur * 0.48));
      const tRestore = window.setTimeout(() => actions.restoreTheme(), Math.round(dur * 0.78));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(tRestore);
        actions.restoreTheme();
      };
    };
  }
  if (demoType === 'extras') {
    return (actions, durationMs) => {
      const dur = Math.max(3400, durationMs || 4600);
      const tExpand = window.setTimeout(
        () => actions.setExtrasExpanded(true),
        Math.round(dur * 0.16)
      );
      const tCollapse = window.setTimeout(
        () => actions.setExtrasExpanded(false),
        Math.round(dur * 0.82)
      );
      return () => {
        window.clearTimeout(tExpand);
        window.clearTimeout(tCollapse);
        actions.setExtrasExpanded(false);
      };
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
      runDemo: attachSectionDemo(section.demoType),
    };
  }
);
