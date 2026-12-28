import type { ActiveScreen } from '../types/tracker';

/**
 * Classification of website updates:
 * - 'form-change': Updates inside setup/onboarding/profile forms -> ALWAYS triggers update screen & live notification.
 * - 'new-feature': Brand-new features added to the platform -> ALWAYS triggers update screen & live notification.
 * - 'main-screen-only': Layout/text/visual adjustments on the main home screen only -> EXCLUDED from update screen/banner & notification.
 * - 'accessible-without-reset': Edits inside existing sections the user can already visit without resetting -> EXCLUDED from update screen/banner & notification.
 */
export type UpdateChangeScope =
  | 'form-change'
  | 'new-feature'
  | 'main-screen-only'
  | 'accessible-without-reset';

export interface AppUpdateChangeItem {
  id: string;
  scope: UpdateChangeScope;
  emoji?: string;
  title: string;
  description: string;
  actionScreen?: ActiveScreen;
  actionLabel?: string;
  customAction?: 'open-guide' | 'open-cloud-sync' | 'open-notifications';
}

export interface AppReleaseEntry {
  version: string;
  releasedAt: string;
  headline: string;
  summary: string;
  changes: AppUpdateChangeItem[];
}

export interface PendingAppUpdateSummary {
  latestVersion: string;
  headline: string;
  releasedAt: string;
  changes: AppUpdateChangeItem[];
  isLiveServerUpdate?: boolean;
}

export const SEEN_APP_VERSION_KEY = 'zenith_seen_app_version';
export const NOTIFIED_APP_VERSION_KEY = 'zenith_notified_app_version';
export const RESOLVED_UPDATE_FEATURES_KEY = 'goalbeam_resolved_update_features';
export const SYNC_BANNER_DISMISSED_KEY = 'goalbeam_sync_banner_dismissed';

export function loadResolvedUpdateFeatureIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RESOLVED_UPDATE_FEATURES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function markUpdateFeatureResolved(featureId: string): string[] {
  const existing = loadResolvedUpdateFeatureIds();
  if (!featureId || existing.includes(featureId)) return existing;
  const next = [...existing, featureId].slice(-200);
  try {
    localStorage.setItem(RESOLVED_UPDATE_FEATURES_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

/**
 * Current baseline release version.
 * Whenever you deploy a future update:
 * 1. Bump CURRENT_APP_VERSION (e.g. '2026.12.06.1')
 * 2. Append a matching AppReleaseEntry to APP_RELEASES below.
 *    - Mark form changes as scope: 'form-change'
 *    - Mark new features as scope: 'new-feature'
 *    - Mark home/main-screen tweaks as scope: 'main-screen-only' (automatically excluded from banner/notification)
 *    - Mark existing-section tweaks as scope: 'accessible-without-reset' (automatically excluded from banner/notification)
 */
export const CURRENT_APP_VERSION = '2026.12.28.1';

export const APP_RELEASES: AppReleaseEntry[] = [
  {
    version: '2026.11.22.1',
    releasedAt: '2026-11-22T02:15:00.000Z',
    headline: 'Baseline Release',
    summary: 'Core CBSE Class 10 study workspace with smart update notifications.',
    changes: [],
  },
  {
    version: '2026.12.06.1',
    releasedAt: '2026-12-06T02:00:00.000Z',
    headline: 'Fresh Features & Smarter Sync Ready!',
    summary: 'Short & crisp highlights of what is new on Goalbeam.',
    changes: [
      {
        id: 'cross-device-sync',
        scope: 'new-feature',
        emoji: '☁️',
        title: 'Google Account Sync',
        description: 'Open your exact same study progress live across any phone or PC.',
        actionScreen: 'settings',
        actionLabel: 'Set Up Sync',
        customAction: 'open-cloud-sync',
      },
      {
        id: 'device-only-logout',
        scope: 'new-feature',
        emoji: '📱',
        title: 'Device-Only Logout Option',
        description: 'Log out from one device safely without deleting saved cloud progress.',
        actionScreen: 'settings',
        actionLabel: 'View in Settings',
      },
      {
        id: 'ai-voice-guide',
        scope: 'new-feature',
        emoji: '🎙️',
        title: 'AI Voice Website Guide',
        description: 'Live interactive voice walkthrough in English, Hindi, or Hinglish.',
        actionScreen: 'dashboard',
        actionLabel: 'Open Guide',
        customAction: 'open-guide',
      },
      {
        id: 'daily-notif-toaster',
        scope: 'new-feature',
        emoji: '🔔',
        title: 'One-Tap Daily Target Alerts',
        description: 'Quick banner on the main screen to turn on daily study notifications.',
        actionScreen: 'settings',
        actionLabel: 'Alert Settings',
        customAction: 'open-notifications',
      },
      {
        id: 'insights-zones-dropdown',
        scope: 'new-feature',
        emoji: '📊',
        title: 'Smarter Insights & Focus Topics',
        description: 'Today completion, exact improvement topics, and zone filter dropdown.',
        actionScreen: 'insights',
        actionLabel: 'Open Insights',
      },
    ],
  },
  {
    version: '2026.12.08.1',
    releasedAt: '2026-12-08T04:15:00.000Z',
    headline: 'Live Google Account Sync & Corner Toasters Ready!',
    summary: 'Automatic cross-device Google account sync and non-blocking corner feature toasters.',
    changes: [
      {
        id: 'reliable-cloud-sync-v2',
        scope: 'new-feature',
        emoji: '☁️',
        title: 'Automatic Google Account Sync',
        description: 'Sign in with Google once and changes auto-update live across all your devices.',
        actionScreen: 'settings',
        actionLabel: 'Open Sync',
        customAction: 'open-cloud-sync',
      },
      {
        id: 'corner-feature-toaster',
        scope: 'new-feature',
        emoji: '✨',
        title: 'Bottom-Corner Feature Toaster',
        description: 'New updates pop up gently from the bottom corner without blocking your screen.',
        actionScreen: 'dashboard',
        actionLabel: 'Home',
      },
    ],
  },
  {
    version: '2026.12.24.1',
    releasedAt: '2026-12-24T02:25:00.000Z',
    headline: 'Winter Lights, Card Snow & Auto Daily Streak!',
    summary: '7-day seasonal snow and blinking pinned-bar lights plus automatic daily-visit streaks.',
    changes: [
      {
        id: 'winter-snow-blinking-lights',
        scope: 'new-feature',
        emoji: '❄️',
        title: 'Winter Snow & Blinking Lights',
        description: 'Card-top snowdrifts, falling snowflakes, and blinking lights on the top pinned bar. Auto-removes on Jan 12, 2027.',
        actionScreen: 'dashboard',
        actionLabel: 'See It Live',
      },
      {
        id: 'daily-first-visit-streak',
        scope: 'new-feature',
        emoji: '🔥',
        title: 'Auto First-Visit Daily Streak',
        description: 'Your streak counts automatically once on your first visit each day (after 5:00 AM rollover) with a celebratory pulse.',
        actionScreen: 'dashboard',
        actionLabel: 'View Streak',
      },
    ],
  },
  {
    version: '2026.12.26.1',
    releasedAt: '2026-12-26T00:15:00.000Z',
    headline: 'Smarter Chapters, Daily Countdown Alerts & Smoother Motion!',
    summary: 'Single-row smart chapter stages, guaranteed daily subject targets, repaired daily countdown notifications, and buttery transitions.',
    changes: [
      {
        id: 'smart-single-row-chapter-stages',
        scope: 'new-feature',
        emoji: '📚',
        title: 'Smart Single-Row Chapter Stages',
        description: 'Maximum stages fit in one clean row on mobile and desktop. Completed stages move to the dropdown while Doing & Not-Started stay visible.',
        actionScreen: 'chapters',
        actionLabel: 'Open Chapters',
      },
      {
        id: 'guaranteed-per-subject-daily-targets',
        scope: 'new-feature',
        emoji: '🎯',
        title: 'One Daily Target Per Subject',
        description: 'Every enrolled subject gets its own daily target—when NCERT finishes for a subject, it automatically moves to the next priority stage.',
        actionScreen: 'dashboard',
        actionLabel: 'View Targets',
      },
      {
        id: 'daily-countdown-alerts-repair',
        scope: 'new-feature',
        emoji: '⏰',
        title: 'Upgraded Daily Countdown Alerts',
        description: 'Daily exam days-remaining alerts now recalculate live every day, honor your chosen reminder time, and send fresh alerts every slot.',
        actionScreen: 'settings',
        actionLabel: 'Alert Settings',
        customAction: 'open-notifications',
      },
      {
        id: 'repaired-voice-guide-and-smooth-motion',
        scope: 'new-feature',
        emoji: '🎙️',
        title: 'Upgraded Voice Guide & Smoother Transitions',
        description: 'Clearer natural voice narration across every tour step plus smoother screen, modal, and dropdown animations everywhere.',
        actionScreen: 'dashboard',
        actionLabel: 'Open Guide',
        customAction: 'open-guide',
      },
    ],
  },
  {
    version: '2026.12.28.1',
    releasedAt: '2026-12-28T01:55:00.000Z',
    headline: 'Custom Stages per Subject, Board Papers & Waving Streak!',
    summary: 'Independent study stages for every subject, a Full Board Papers & PYQs tracker, lively waving streak fire, centered popups, cleaner mobile layout, and a built-in Update History.',
    changes: [
      {
        id: 'per-subject-custom-stages',
        scope: 'new-feature',
        emoji: '🧩',
        title: 'Custom Study Stages per Subject',
        description: 'Build separate study stages for every subject—like Map Work for SST, Numericals for Science, or Grammar for Languages—right from Chapters or Settings.',
        actionScreen: 'chapters',
        actionLabel: 'Customize Stages',
      },
      {
        id: 'full-board-papers-pyq-tracker',
        scope: 'new-feature',
        emoji: '📄',
        title: 'Full Board Papers & PYQs Tracker',
        description: 'Track full-syllabus CBSE sample papers, past 5-year board papers, pre-boards, and scores inside each subject without cluttering chapter lists.',
        actionScreen: 'chapters',
        actionLabel: 'Open Chapters',
      },
      {
        id: 'lively-waving-streak-flame',
        scope: 'new-feature',
        emoji: '🔥',
        title: 'Lively Waving Streak Flame',
        description: 'Your streak fire now waves continuously and grows brighter with rising embers as your study streak increases.',
        actionScreen: 'dashboard',
        actionLabel: 'View Streak',
      },
      {
        id: 'update-history-and-centered-popups',
        scope: 'new-feature',
        emoji: '🕘',
        title: 'Update History & Centered Popups',
        description: 'Refresh always opens at the top of Home, dialogs open centered on your screen, mobile elements never overlap, and every past release is viewable in Updates.',
        actionScreen: 'dashboard',
        actionLabel: 'Go Home',
      },
    ],
  },
];

/**
 * Strictly permits ONLY form changes and brand-new features in the update screen/notification.
 * Main-screen-only edits and edits in sections accessible without resetting are filtered out.
 */
export function isBannerEligibleChange(change: AppUpdateChangeItem): boolean {
  return change.scope === 'form-change' || change.scope === 'new-feature';
}

export function filterBannerEligibleChanges(
  changes: AppUpdateChangeItem[] | undefined | null
): AppUpdateChangeItem[] {
  if (!Array.isArray(changes)) return [];
  return changes.filter(isBannerEligibleChange);
}

/**
 * Collects all unseen releases newer than `seenVersion` and filters their items
 * to strictly eligible updates ('form-change' | 'new-feature').
 *
 * Returns:
 * - `pending`: Non-null only when at least one unseen 'form-change' or 'new-feature' exists.
 * - `shouldAdvanceSeenTo`: Non-null when newer releases exist but contain ZERO eligible items
 *   (e.g. main-screen-only or accessible-without-reset tweaks), so seenVersion advances silently.
 */
export function collectPendingQualifyingUpdate(
  seenVersion: string | null,
  releases: AppReleaseEntry[] = APP_RELEASES,
  resolvedFeatureIds: string[] = []
): {
  pending: PendingAppUpdateSummary | null;
  shouldAdvanceSeenTo: string | null;
} {
  if (!Array.isArray(releases) || releases.length === 0) {
    return { pending: null, shouldAdvanceSeenTo: null };
  }

  const latest = releases[releases.length - 1];
  if (!latest || !latest.version) {
    return { pending: null, shouldAdvanceSeenTo: null };
  }

  if (seenVersion === latest.version) {
    return { pending: null, shouldAdvanceSeenTo: null };
  }

  let unseenReleases: AppReleaseEntry[] = [];
  if (!seenVersion) {
    unseenReleases = [latest];
  } else {
    const seenIdx = releases.findIndex((r) => r.version === seenVersion);
    unseenReleases = seenIdx >= 0 ? releases.slice(seenIdx + 1) : [latest];
  }

  const resolvedSet = new Set(resolvedFeatureIds);
  const eligibleChanges = unseenReleases
    .flatMap((rel) => filterBannerEligibleChanges(rel.changes))
    .filter((item) => !resolvedSet.has(item.id));

  if (eligibleChanges.length === 0) {
    return {
      pending: null,
      shouldAdvanceSeenTo: latest.version,
    };
  }

  return {
    pending: {
      latestVersion: latest.version,
      headline: latest.headline || 'New Website Update',
      releasedAt: latest.releasedAt,
      changes: eligibleChanges,
    },
    shouldAdvanceSeenTo: null,
  };
}
