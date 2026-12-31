import type { ActiveScreen } from '../types/tracker';

/**
 * SINGLE SOURCE OF TRUTH — FEATURE_UPDATES REGISTRY
 * -----------------------------------------------------------------------------
 * STANDING RULE: Whenever a new feature is added in the future, PREPEND a new
 * entry to the top of `FEATURE_UPDATES` below. Both the right-edge
 * WhatsNewToaster and the header Update History slide-over drawer read
 * automatically from this single array.
 *
 * Each entry supports:
 * - `id`: Unique stable string (used in localStorage for dismissed & snoozed state)
 * - `addedAt`: ISO date string
 * - `expiresAtMs`: Optional epoch ms after which the update hides everywhere
 * - `icon`: Icon key mapped in UpdateHistoryDrawer / WhatsNewToaster
 * - `title`: Short user-facing title
 * - `description`: Crisp 1-2 line summary
 * - `importance`: 'major' (standalone card) | 'minor' (grouped with other small updates into one card)
 * - `tryLabel`: Action button label
 * - `action`: scroll | highlight | toggle-theme | open-modal | navigate | open-url
 */

export type FeatureUpdateIconKey =
  | 'sparkles'
  | 'compass'
  | 'layers'
  | 'file-text'
  | 'flame'
  | 'sun-moon'
  | 'bell'
  | 'cloud'
  | 'snowflake'
  | 'book-open';

export type FeatureUpdateAction =
  | { type: 'scroll'; selector: string; screen?: ActiveScreen }
  | { type: 'highlight'; selector: string; screen?: ActiveScreen }
  | { type: 'toggle-theme' }
  | {
      type: 'open-modal';
      modal: 'guide' | 'share' | 'certificate' | 'cloud-sync' | 'notifications';
    }
  | {
      type: 'navigate';
      screen: ActiveScreen;
      settingsSection?: 'cloud' | 'goals' | 'alerts';
    }
  | { type: 'open-url'; url: string };

export interface FeatureUpdateEntry {
  id: string;
  addedAt: string;
  expiresAtMs?: number;
  icon: FeatureUpdateIconKey;
  title: string;
  description: string;
  tryLabel: string;
  importance?: 'major' | 'minor';
  action: FeatureUpdateAction;
}

export type FeatureUpdateToastPayload =
  | {
      kind: 'single';
      id: string;
      entry: FeatureUpdateEntry;
      ids: string[];
    }
  | {
      kind: 'group';
      id: string;
      title: string;
      addedAt: string;
      entries: FeatureUpdateEntry[];
      ids: string[];
    };

export const FEATURE_UPDATES_DISMISSED_KEY = 'goalbeam_feature_updates_dismissed_v1';
export const FEATURE_UPDATES_SNOOZED_KEY = 'goalbeam_feature_updates_snoozed_v1';
export const FEATURE_UPDATES_SYNC_EVENT = 'goalbeam:feature-updates-sync';
export const FEATURE_UPDATE_SNOOZE_MS = 24 * 60 * 60 * 1000;
export const FEATURE_UPDATE_TOAST_WINDOW_MS = 48 * 60 * 60 * 1000;

export const FEATURE_UPDATES: FeatureUpdateEntry[] = [
  {
    id: 'white-rain-mode-toggle-2026-12-31',
    addedAt: '2026-12-31T10:33:00.000Z',
    icon: 'sun-moon',
    title: 'White Particle Rain Mode Switch',
    description:
      'Header mode switch now shows a clean toggle only, and switching triggers a smooth 4.5-second white particle rain sweep across the screen.',
    tryLabel: 'Try Toggle',
    importance: 'minor',
    action: { type: 'toggle-theme' },
  },
  {
    id: 'guide-preload-sync-2026-12-30',
    addedAt: '2026-12-30T10:58:00.000Z',
    icon: 'compass',
    title: 'Instant Synced Website Guide',
    description:
      'Guide voice clips preload during startup and lock every scroll, spotlight, and live preview directly to playback.',
    tryLabel: 'Open Guide',
    importance: 'minor',
    action: { type: 'open-modal', modal: 'guide' },
  },
  {
    id: 'desktop-streak-flame-fix-2026-12-30',
    addedAt: '2026-12-30T10:51:00.000Z',
    icon: 'flame',
    title: 'Streak Fire Wave on Desktop',
    description:
      'Fixed the Day Streak fire flame so it waves smoothly on laptops and big screens just like on mobile.',
    tryLabel: 'View Streak',
    importance: 'minor',
    action: { type: 'highlight', selector: '.dash-streak-pill', screen: 'dashboard' },
  },
  {
    id: 'grouped-bottom-right-toaster-2026-12-30',
    addedAt: '2026-12-30T10:45:00.000Z',
    icon: 'sparkles',
    title: 'Grouped Bottom-Right Update Card',
    description:
      'Small updates bundle into one distinct bottom-right card, while major features appear separately.',
    tryLabel: 'See History',
    importance: 'minor',
    action: { type: 'navigate', screen: 'dashboard' },
  },
  {
    id: 'subject-specific-auto-numbered-stages-2026-12-29',
    addedAt: '2026-12-29T00:00:00.000Z',
    icon: 'file-text',
    title: 'Subject-Specific Auto-Numbered Stages',
    description:
      'Pick extras like Sample Papers, PYQs, Mock Tests, or custom items inside Customize Stages—set your count and track auto-numbered chips per subject.',
    tryLabel: 'Open Chapters',
    importance: 'major',
    action: { type: 'navigate', screen: 'chapters' },
  },
  {
    id: 'floating-3d-hero-logo-2026-12-28',
    addedAt: '2026-12-28T06:00:00.000Z',
    icon: 'compass',
    title: 'Floating 3D Parallax Hero Emblem',
    description:
      'Move your cursor or gently tilt your phone to see the hero GOALBEAM emblem lift, tilt in 3D, and catch a soft specular sheen.',
    tryLabel: 'Try Emblem',
    action: { type: 'highlight', selector: '#hero-brand-logo-slot', screen: 'dashboard' },
  },
  {
    id: 'star-blink-theme-transition-2026-12-28',
    addedAt: '2026-12-28T05:45:00.000Z',
    icon: 'sun-moon',
    title: 'Dusk ↔ Pearl Star-Blink Transition',
    description:
      'Switching between Dusk and Pearl now floats the brand emblem to center stage with a luminous starburst flash and smooth surface cross-fade.',
    tryLabel: 'Switch Mode',
    action: { type: 'toggle-theme' },
  },
  {
    id: 'whats-new-drawer-and-toaster-2026-12-28',
    addedAt: '2026-12-28T05:30:00.000Z',
    icon: 'sparkles',
    title: 'Live Update History Drawer & Toaster',
    description:
      'Tap the sparkles icon in the top header anytime to browse new releases, jump straight to features, or snooze alerts for 24 hours.',
    tryLabel: 'Highlight Button',
    action: { type: 'highlight', selector: '[data-guide-target="updates-button"]' },
  },
  {
    id: 'per-subject-custom-stages-2026-12-28',
    addedAt: '2026-12-28T01:55:00.000Z',
    icon: 'layers',
    title: 'Custom Study Stages per Subject',
    description:
      'Build independent stages for every subject—like Map Work for SST, Numericals for Science, or Grammar for Languages—inside Chapters or Settings.',
    tryLabel: 'Open Chapters',
    action: { type: 'navigate', screen: 'chapters' },
  },
  {
    id: 'lively-waving-streak-flame-2026-12-28',
    addedAt: '2026-12-28T01:25:00.000Z',
    icon: 'flame',
    title: 'Lively Waving Streak Flame',
    description:
      'Your daily streak fire waves continuously and grows brighter with higher streaks, keeping momentum visible right on Home.',
    tryLabel: 'View Streak',
    action: { type: 'highlight', selector: '.dash-streak-pill', screen: 'dashboard' },
  },
  {
    id: 'daily-countdown-alerts-2026-12-26',
    addedAt: '2026-12-26T00:15:00.000Z',
    icon: 'bell',
    title: 'Upgraded Daily Countdown Alerts',
    description:
      'Daily exam countdown alerts recalculate live every day, respect your chosen reminder time, and support rich OS previews.',
    tryLabel: 'Alert Settings',
    action: { type: 'open-modal', modal: 'notifications' },
  },
  {
    id: 'smart-single-row-chapter-stages-2026-12-26',
    addedAt: '2026-12-26T00:10:00.000Z',
    icon: 'layers',
    title: 'Smart Single-Row Chapter Stages',
    description:
      'More stages fit cleanly in one row on mobile and desktop while completed stages tuck neatly into the dropdown.',
    tryLabel: 'Open Chapters',
    action: { type: 'navigate', screen: 'chapters' },
  },
  {
    id: 'guaranteed-per-subject-daily-targets-2026-12-26',
    addedAt: '2026-12-26T00:05:00.000Z',
    icon: 'compass',
    title: 'One Daily Target Per Subject',
    description:
      'Every enrolled subject gets its own daily target—moving smoothly from NCERT to the next priority stage automatically.',
    tryLabel: 'View Targets',
    action: { type: 'scroll', selector: '[data-guide-target="kpi-strip"]', screen: 'dashboard' },
  },
  {
    id: 'ai-voice-website-guide-2026-12-26',
    addedAt: '2026-12-26T00:00:00.000Z',
    icon: 'book-open',
    title: 'Interactive Voice Website Guide',
    description:
      'Launch a guided walkthrough with live on-screen spotlights in English, Hindi, or Hinglish across every study workspace.',
    tryLabel: 'Open Guide',
    action: { type: 'open-modal', modal: 'guide' },
  },
  {
    id: 'winter-snow-lights-2026-12-24',
    addedAt: '2026-12-24T02:25:00.000Z',
    expiresAtMs: Date.parse('2026-12-31T00:00:00.000Z'),
    icon: 'snowflake',
    title: 'Winter Snow & Blinking Lights',
    description:
      'Card-top snowdrifts, gentle falling snowflakes, and blinking lights brighten the workspace during the holiday week.',
    tryLabel: 'See It Live',
    action: { type: 'scroll', selector: '[data-guide-target="hero-welcome"]', screen: 'dashboard' },
  },
  {
    id: 'daily-first-visit-streak-2026-12-24',
    addedAt: '2026-12-24T02:20:00.000Z',
    icon: 'flame',
    title: 'Auto First-Visit Daily Streak',
    description:
      'Your study streak updates automatically once on your first visit each day after the 5:00 AM rollover.',
    tryLabel: 'View Streak',
    action: { type: 'highlight', selector: '.dash-streak-pill', screen: 'dashboard' },
  },
  {
    id: 'cross-device-google-sync-2026-12-08',
    addedAt: '2026-12-08T04:15:00.000Z',
    icon: 'cloud',
    title: 'Automatic Google Account Sync',
    description:
      'Sign in with Google once to keep your study progress synced live across phones, tablets, and desktops.',
    tryLabel: 'Open Sync',
    action: { type: 'open-modal', modal: 'cloud-sync' },
  },
  {
    id: 'insights-zones-dropdown-2026-12-06',
    addedAt: '2026-12-06T02:05:00.000Z',
    icon: 'layers',
    title: 'Smarter Insights & Focus Topics',
    description:
      'Track today completion, lagging high-yield chapters, and Priority Zone filters inside Insights.',
    tryLabel: 'Open Insights',
    action: { type: 'navigate', screen: 'insights' },
  },
  {
    id: 'device-only-logout-2026-12-06',
    addedAt: '2026-12-06T02:00:00.000Z',
    icon: 'cloud',
    title: 'Device-Only Logout Option',
    description:
      'Sign out cleanly from a single device without deleting your saved cloud progress.',
    tryLabel: 'Open Settings',
    action: { type: 'navigate', screen: 'settings', settingsSection: 'cloud' },
  },
];

export function isWithinFeatureUpdateToastWindow(
  entry: FeatureUpdateEntry,
  now: number = Date.now()
): boolean {
  const addedMs = Date.parse(entry.addedAt);
  if (!Number.isFinite(addedMs)) return false;
  const ageMs = now - addedMs;
  // Allow slight future clock skew (up to 1 hour) and strictly cap toast visibility to 48 hours
  return ageMs >= -60 * 60 * 1000 && ageMs <= FEATURE_UPDATE_TOAST_WINDOW_MS;
}

export function mergeFeatureUpdates(
  local: FeatureUpdateEntry[],
  remote: FeatureUpdateEntry[] | undefined | null
): FeatureUpdateEntry[] {
  const byId = new Map<string, FeatureUpdateEntry>();
  for (const item of local) {
    if (item && typeof item.id === 'string' && item.id.trim()) {
      byId.set(item.id, item);
    }
  }
  if (Array.isArray(remote)) {
    for (const item of remote) {
      if (
        item &&
        typeof item.id === 'string' &&
        item.id.trim() &&
        typeof item.title === 'string' &&
        typeof item.addedAt === 'string'
      ) {
        byId.set(item.id, item);
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt));
}

export function formatFeatureUpdateDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getAllFeatureUpdates(
  extraUpdates: FeatureUpdateEntry[] = []
): FeatureUpdateEntry[] {
  return mergeFeatureUpdates(FEATURE_UPDATES, extraUpdates);
}

export function getActiveFeatureUpdates(
  now: number = Date.now(),
  extraUpdates: FeatureUpdateEntry[] = []
): FeatureUpdateEntry[] {
  return getAllFeatureUpdates(extraUpdates).filter(
    (entry) => typeof entry.expiresAtMs !== 'number' || entry.expiresAtMs > now
  );
}

export function loadDismissedFeatureUpdateIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FEATURE_UPDATES_DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveDismissedFeatureUpdateIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids)).slice(-300);
    localStorage.setItem(FEATURE_UPDATES_DISMISSED_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function loadSnoozedFeatureUpdates(now: number = Date.now()): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FEATURE_UPDATES_SNOOZED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const cleaned: Record<string, number> = {};
    for (const [id, until] of Object.entries(parsed)) {
      if (typeof until === 'number' && Number.isFinite(until) && until > now) {
        cleaned[id] = until;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function saveSnoozedFeatureUpdates(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FEATURE_UPDATES_SNOOZED_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function emitFeatureUpdatesSync(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(FEATURE_UPDATES_SYNC_EVENT));
}
