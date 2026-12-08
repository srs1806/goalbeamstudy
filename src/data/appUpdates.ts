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
export const CURRENT_APP_VERSION = '2026.12.08.1';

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
        emoji: '🔐',
        title: 'Username & Password Sync',
        description: 'Open your exact same account & study data on any phone or PC.',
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
    headline: 'Instant Cloud Sync & Corner Toasters Ready!',
    summary: 'Upgraded cross-device username/password sync and non-blocking corner feature toasters.',
    changes: [
      {
        id: 'reliable-cloud-sync-v2',
        scope: 'new-feature',
        emoji: '🔐',
        title: 'Upgraded Username & Password Sync',
        description: 'Faster sign-in, password preview, and reliable auto-sync across devices.',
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
  releases: AppReleaseEntry[] = APP_RELEASES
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

  const eligibleChanges = unseenReleases.flatMap((rel) =>
    filterBannerEligibleChanges(rel.changes)
  );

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
