import { Profile, LanguageMode, MorningSoundType, PriorityZone, StageKey } from '../types/tracker';
export type { MorningSoundType };
import { getDaysUntilFirstPaper, getOverallStats, getTodaysFocus } from './planner';
import {
  getLocalizedSubjectName,
  getLocalizedGroupName,
  getLocalizedChapterName,
  getLocalizedChapterPrefix,
} from './chapterTranslations';
import { getSubjectColorTheme as getRegistryTheme } from './subjectColors';
import { DEPLOY_BASE_PREFIX, getAppAssetUrl } from './seoMetadata';
import { SITE_CATALOG } from '../data/siteManifest';
import {
  buildExamDaysNotificationCopy,
  drawExamCountdownScene,
  waitForHandwritingFontsReady,
} from './examCountdownMood';

export interface NotificationSettings {
  enabled: boolean;
  morningReminderTime: string; // "05:00"
  studyStartTime?: string; // "05:00"
  studyEndTime?: string; // "22:00"
  lastNotifiedDate?: string; // "YYYY-MM-DD"
  soundType?: MorningSoundType;
}

export interface MorningSoundOption {
  id: MorningSoundType;
  name: string;
  badge: string;
  description: string;
}

export const MORNING_SOUND_OPTIONS: MorningSoundOption[] = [
  {
    id: 'zenith-symphony',
    name: 'Default Device Sound',
    badge: 'System Notification Tone',
    description: 'Uses your phone/PC default OS notification sound (no custom chime)',
  },
];

export interface SectionTargetCard {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sectionName: string;
  chapterId: string;
  chapterNo: number;
  chapterPrefix: string;
  chapterName: string;
  nextStageKey: StageKey;
  nextStageLabel: string;
  completedStagesCount: number;
  totalStagesCount: number;
  highYield: boolean;
  priorityZone?: PriorityZone;
  subjectPercentComplete: number;
  stagesPerDayNeeded: number;
  // Vibrant distinct colour theme per subject
  colorName: string;
  colorEmoji: string;
  hexPrimary: string;
  hexSecondary: string;
  gradientClass: string;
  borderClass: string;
  badgeBgClass: string;
  textAccentClass: string;
}

export interface ScheduleSlotItem {
  slotId: string;
  timeRange: string;
  title: string;
  subtitle: string;
  taskSummary: string;
  badge: string;
  gradientClass: string;
  borderClass: string;
  textClass: string;
}

export interface MorningNotificationPayload {
  id: string;
  triggeredAt: string;
  studentName: string;
  cycleDateKey: string;
  cycleDateFormatted: string;
  reminderTime: string;
  daysLeft: number;
  firstPaperDate: string;
  streakCount: number;
  overallPercent: number;
  targetPercentage: number;
  dailyHourGoal: number;
  dailyStageGoal: number;
  stagesRemaining: number;
  soundType: MorningSoundType;
  soundName: string;
  sectionTargets: SectionTargetCard[];
  scheduleSlots: ScheduleSlotItem[];
  previewMode?: 'screens' | 'targets';
  sentToDevice?: boolean;
  permission?: NotificationPermission;
}

export const MORNING_NOTIFICATION_EVENT = 'zenith:morning-notification';

export const LAST_VISIT_STORAGE_KEY = 'zenith_last_visit_timestamp';
export const NOTIFS_PAUSED_INACTIVITY_KEY = 'zenith_notifs_paused_inactivity';
export const VISIT_COUNT_STORAGE_KEY = 'zenith_user_visit_count';
export const NOTIF_PROMPT_DISMISSED_KEY = 'zenith_morning_notif_prompt_dismissed';
export const DEVICE_NOTIF_CONFIRMED_KEY = 'goalbeam_device_notif_confirmed';

export function isDeviceDailyNotifConfirmed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(DEVICE_NOTIF_CONFIRMED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDeviceDailyNotifConfirmed(confirmed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (confirmed) {
      localStorage.setItem(DEVICE_NOTIF_CONFIRMED_KEY, 'true');
    } else {
      localStorage.removeItem(DEVICE_NOTIF_CONFIRMED_KEY);
    }
  } catch {}
}

/**
 * Returns total recorded visits across sessions.
 */
export function getUserVisitCount(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const val = localStorage.getItem(VISIT_COUNT_STORAGE_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch {
    return 1;
  }
}

/**
 * Records and increments user visit count on website visit.
 * Only increments once per browser session.
 */
export function recordAndIncrementUserVisit(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const sessionMark = sessionStorage.getItem('zenith_session_visit_counted');
    const current = getUserVisitCount();
    if (!sessionMark) {
      const next = current + 1;
      localStorage.setItem(VISIT_COUNT_STORAGE_KEY, String(next));
      sessionStorage.setItem('zenith_session_visit_counted', 'true');
      return next;
    }
    return current;
  } catch {
    return 1;
  }
}

/**
 * Determines whether the 5:00 AM notification prompt modal should be shown:
 * Strictly suppressed on 1st-ever visit. Triggers on 2nd visit onwards until answered.
 */
export function shouldPromptMorningNotification(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const dismissed = localStorage.getItem(NOTIF_PROMPT_DISMISSED_KEY);
    if (dismissed === 'true') return false;
    const visits = getUserVisitCount();
    // Do NOT display on user's first-ever visit (visits < 2). Show only on visit 2 or later.
    return visits >= 2;
  } catch {
    return false;
  }
}

/**
 * Dismisses the morning notification prompt and records preference.
 */
export function dismissMorningNotificationPrompt(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(NOTIF_PROMPT_DISMISSED_KEY, 'true');
  } catch {}
}

/**
 * Check if the browser supports the Web Notification API
 */
export function isNotificationSupported(): boolean {
  try {
    return typeof window !== 'undefined' && 'Notification' in window && typeof Notification !== 'undefined';
  } catch {
    return false;
  }
}

/**
 * Get current notification permission safely from the browser.
 */
export function getNotificationPermission(): NotificationPermission {
  if (typeof window === 'undefined' || !isNotificationSupported()) return 'default';
  try {
    return Notification.permission;
  } catch {
    return 'default';
  }
}

function getAbsoluteAssetUrl(relativePath: string): string {
  const rel = getAppAssetUrl(relativePath);
  if (typeof window !== 'undefined' && window.location?.origin) {
    try {
      return new URL(rel, window.location.origin).href;
    } catch {
      return rel;
    }
  }
  return rel;
}

let hasCheckedSwUpdateThisSession = false;

/**
 * Ensures the notification service worker is registered, refreshed, and activated cleanly.
 */
async function ensureActiveNotificationSW(timeoutMs: number = 4500): Promise<ServiceWorkerRegistration | undefined> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return undefined;
  try {
    const swScope = DEPLOY_BASE_PREFIX ? `${DEPLOY_BASE_PREFIX}/` : '/';
    let reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    if (!reg) {
      reg = await navigator.serviceWorker
        .register(getAppAssetUrl('sw-notifications.js'), { scope: swScope, updateViaCache: 'none' })
        .catch(() => undefined);
    } else if (!hasCheckedSwUpdateThisSession && typeof reg.update === 'function') {
      hasCheckedSwUpdateThisSession = true;
      void reg.update().catch(() => {});
    }
    if (reg?.active) return reg;

    // Wait for installing/waiting worker to activate (needed on Android Chrome where new Notification() is disallowed)
    const worker = reg?.installing || reg?.waiting;
    if (worker) {
      await Promise.race([
        new Promise<void>((resolve) => {
          if (worker.state === 'activated') {
            resolve();
            return;
          }
          const onStateChange = () => {
            if (worker.state === 'activated' || worker.state === 'redundant') {
              worker.removeEventListener('statechange', onStateChange);
              resolve();
            }
          };
          worker.addEventListener('statechange', onStateChange);
        }),
        new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
      ]);
      if (reg?.active) return reg;
    }

    const readyReg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), timeoutMs)),
    ]).catch(() => undefined);

    return readyReg || reg;
  } catch {
    return undefined;
  }
}

/**
 * Eagerly warms up the notification Service Worker on app boot so manual alerts and
 * scheduled notifications never cold-start or race against a missing worker.
 */
export function warmUpNotificationServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  void ensureActiveNotificationSW(4500);
}

function getDeviceTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && typeof tz === 'string') {
      new Intl.DateTimeFormat(undefined, { timeZone: tz });
      return tz;
    }
  } catch {
    // Fallback below
  }
  return 'Asia/Kolkata';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const PUSH_ENDPOINT_STORAGE_KEY = 'goalbeam_push_endpoint';
let lastSyncedPushSignature = '';

function savePushEndpointLocal(endpoint: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (endpoint) {
      localStorage.setItem(PUSH_ENDPOINT_STORAGE_KEY, endpoint);
    } else {
      localStorage.removeItem(PUSH_ENDPOINT_STORAGE_KEY);
    }
  } catch {}
}

function getPushEndpointLocal(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(PUSH_ENDPOINT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export async function isWebPushSubscribed(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    if (!reg || !reg.pushManager) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}

export async function ensurePushSubscription(
  profile: Profile,
  options?: { forceSync?: boolean }
): Promise<{ subscribed: boolean; reason?: string }> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { subscribed: false, reason: 'unavailable' };
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { subscribed: false, reason: 'unsupported' };
  }

  const isEnabled = profile.notificationSettings?.enabled !== false;
  const isPaused = isNotificationsPausedForInactivity();
  const perm = getNotificationPermission();

  if (perm !== 'granted') {
    return { subscribed: false, reason: perm };
  }

  try {
    const reg = await ensureActiveNotificationSW(5000);
    if (!reg || !reg.pushManager) {
      return { subscribed: false, reason: 'sw-unavailable' };
    }

    let sub = await reg.pushManager.getSubscription().catch(() => null);

    if (!isEnabled) {
      if (sub) {
        const endpoint = sub.endpoint;
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint }),
        }).catch(() => {});
        savePushEndpointLocal('');
        lastSyncedPushSignature = '';
      }
      return { subscribed: false, reason: 'disabled' };
    }

    if (!sub) {
      const keyRes = await fetch('/api/push/public-key', { cache: 'no-store' });
      if (!keyRes.ok) {
        return { subscribed: false, reason: 'server-unavailable' };
      }
      const keyData = await keyRes.json();
      if (!keyData?.publicKey || typeof keyData.publicKey !== 'string') {
        return { subscribed: false, reason: 'missing-key' };
      }

      const appServerKey = urlBase64ToUint8Array(keyData.publicKey);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey as BufferSource,
      });
    }

    const subJson = sub.toJSON();
    if (!subJson?.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      return { subscribed: false, reason: 'invalid-subscription' };
    }

    savePushEndpointLocal(subJson.endpoint);

    const timezone = getDeviceTimezone();
    const lastFiredSlotKey = getLocalFiredNotificationSlot();
    const morningReminderTime = profile.notificationSettings?.morningReminderTime || '05:00';
    const firstPaperDate = profile.firstPaperDate || '';
    const appUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? new URL(getAppAssetUrl('?action=open-targets'), window.location.origin).href
        : '';

    const sig = JSON.stringify([
      subJson.endpoint,
      isEnabled,
      isPaused,
      firstPaperDate,
      morningReminderTime,
      timezone,
      lastFiredSlotKey,
    ]);
    if (!options?.forceSync && sig === lastSyncedPushSignature) {
      return { subscribed: true };
    }

    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: {
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
        },
        enabled: isEnabled,
        paused: isPaused,
        firstPaperDate,
        morningReminderTime,
        timezone,
        lastFiredSlotKey,
        appUrl,
      }),
    });

    if (res.ok) {
      lastSyncedPushSignature = sig;
      return { subscribed: true };
    }
    return { subscribed: false, reason: 'sync-failed' };
  } catch {
    return { subscribed: false, reason: 'error' };
  }
}

export async function unsubscribePushNotifications(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    const sub = reg?.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
    const endpoint = sub?.endpoint || getPushEndpointLocal();
    if (endpoint) {
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
    if (sub) {
      await sub.unsubscribe().catch(() => {});
    }
    savePushEndpointLocal('');
    lastSyncedPushSignature = '';
  } catch {}
}

export async function ackSlotWithServer(slotKey: string): Promise<void> {
  if (!slotKey || typeof slotKey !== 'string') return;
  const endpoint = getPushEndpointLocal();
  if (!endpoint) return;
  try {
    await fetch('/api/push/ack-slot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint, slotKey }),
    });
  } catch {
    // Offline or server unavailable; local + SW deduplication still protects this device
  }
}

export async function sendServerPushTest(profile: Profile): Promise<boolean> {
  try {
    const ensured = await ensurePushSubscription(profile, { forceSync: true });
    if (!ensured.subscribed) return false;
    const endpoint = getPushEndpointLocal();
    if (!endpoint) return false;
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getSwLastFiredSlot(timeoutMs: number = 350): Promise<string> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return '';
  try {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    const worker = reg?.active || navigator.serviceWorker.controller;
    if (!worker || typeof MessageChannel === 'undefined') return '';

    return await new Promise<string>((resolve) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => {
        try {
          channel.port1.close();
        } catch {}
        resolve('');
      }, timeoutMs);
      channel.port1.onmessage = (evt) => {
        clearTimeout(timer);
        try {
          channel.port1.close();
        } catch {}
        const key = evt?.data?.lastFiredSlotKey;
        resolve(typeof key === 'string' ? key : '');
      };
      try {
        worker.postMessage({ type: 'GET_NOTIF_STATE' }, [channel.port2]);
      } catch {
        clearTimeout(timer);
        resolve('');
      }
    });
  } catch {
    return '';
  }
}

export async function markNotificationSlotFired(slotKey: string): Promise<void> {
  if (!slotKey || typeof slotKey !== 'string') return;
  const current = getLocalFiredNotificationSlot();
  const merged = pickLatestSlotKey(current, slotKey);
  if (merged && typeof window !== 'undefined') {
    try {
      localStorage.setItem(FIRED_SLOTS_STORAGE_KEY, merged);
    } catch {}
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
      const worker = reg?.active || reg?.waiting || navigator.serviceWorker.controller;
      worker?.postMessage({ type: 'MARK_SLOT_FIRED', slotKey: merged });
    } catch {}
  }

  void ackSlotWithServer(merged);
}

/**
 * Request real notification permission from the student's operating system/browser.
 * CRITICAL: Call Notification.requestPermission() FIRST synchronously before any awaits
 * so the browser keeps the user-gesture token intact (required by Safari, Firefox & Mobile Chrome).
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !isNotificationSupported()) return 'default';

  let perm = getNotificationPermission();
  try {
    if (perm === 'default' && typeof Notification.requestPermission === 'function') {
      perm = await Notification.requestPermission();
    }
  } catch (err) {
    console.warn('Notification permission request:', err);
    perm = getNotificationPermission();
  }

  // Register SW in the background AFTER permission call so gesture token is never consumed first
  void ensureActiveNotificationSW().then((reg) => {
    if (reg && 'periodicSync' in reg && perm === 'granted') {
      try {
        void (reg as any).periodicSync.register('goalbeam-daily-target', {
          minInterval: 4 * 60 * 60 * 1000,
        });
      } catch {
        // Periodic background sync requires installed PWA & Chromium permission
      }
    }
  });

  return perm;
}

export async function syncDailyNotificationScheduleToSW(
  profile: Profile,
  language: LanguageMode = 'en'
): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const effectiveReg = await ensureActiveNotificationSW(3000);
    const targetWorker = effectiveReg?.active || effectiveReg?.waiting || effectiveReg?.installing;
    if (!targetWorker) return;

    const payload = buildSectionWiseMorningPayload(profile, language);
    const { title, body } = buildExamDaysNotificationCopy(payload.daysLeft, payload.firstPaperDate);
    const bannerImage = await generateExamCountdownBannerDataUrl(
      payload.daysLeft,
      payload.firstPaperDate
    );

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : SITE_CATALOG.fallbackUrl;
    const targetUrl = new URL(getAppAssetUrl('?action=open-targets'), origin).href;

    targetWorker.postMessage({
      type: 'SYNC_DAILY_NOTIFICATION_CONFIG',
      config: {
        enabled: profile.notificationSettings?.enabled !== false,
        paused: isNotificationsPausedForInactivity(),
        lastFiredSlotKey: getLocalFiredNotificationSlot(),
        firstPaperDate: payload.firstPaperDate,
        morningReminderTime: payload.reminderTime || '05:00',
        timezone: getDeviceTimezone(),
        imageDaysLeft: payload.daysLeft,
        title,
        body,
        image: bannerImage,
        icon: getAbsoluteAssetUrl('logo.png'),
        badge: getAbsoluteAssetUrl('logo.png'),
        targetUrl,
      },
    });

    // Keep background Web Push subscription synced whenever permission is granted
    if (getNotificationPermission() === 'granted') {
      void ensurePushSubscription(profile);
    }
  } catch {
    // Ignore SW sync failures
  }
}

/**
 * Records student visit timestamp and checks if 3 consecutive days passed without visiting
 */
export function recordUserVisit(): { wasAwayFor3Days: boolean; isPaused: boolean } {
  if (typeof window === 'undefined') return { wasAwayFor3Days: false, isPaused: false };
  try {
    const lastVisitStr = localStorage.getItem(LAST_VISIT_STORAGE_KEY);
    const isPausedAlready = localStorage.getItem(NOTIFS_PAUSED_INACTIVITY_KEY) === 'true';
    const now = Date.now();
    const lastVisit = lastVisitStr ? parseInt(lastVisitStr, 10) : 0;

    // 3 days = 72 hours
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const wasAwayFor3Days = lastVisit > 0 && (now - lastVisit) >= threeDaysMs;

    if (wasAwayFor3Days && !isPausedAlready) {
      localStorage.setItem(NOTIFS_PAUSED_INACTIVITY_KEY, 'true');
      return { wasAwayFor3Days: true, isPaused: true };
    }

    if (isPausedAlready) {
      return { wasAwayFor3Days: true, isPaused: true };
    }

    // Active continuous visit
    localStorage.setItem(LAST_VISIT_STORAGE_KEY, String(now));
    return { wasAwayFor3Days: false, isPaused: false };
  } catch {
    return { wasAwayFor3Days: false, isPaused: false };
  }
}

export function isNotificationsPausedForInactivity(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(NOTIFS_PAUSED_INACTIVITY_KEY) === 'true';
  } catch {
    return false;
  }
}

export function resumeNotificationsAfterInactivity(profile: Profile, lang: LanguageMode = 'en'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(NOTIFS_PAUSED_INACTIVITY_KEY);
    localStorage.setItem(LAST_VISIT_STORAGE_KEY, String(Date.now()));
  } catch {}
  // Immediately dispatch today's target to device notification tray
  void sendMorningStudyReminder(profile, lang, false, 'targets', { bypassInactivityPause: true });
}

export function pauseNotificationsAfterInactivity(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(NOTIFS_PAUSED_INACTIVITY_KEY, 'true');
    localStorage.setItem(LAST_VISIT_STORAGE_KEY, String(Date.now()));
  } catch {}
}

/**
 * Distinct Colour Palette Mapper so every subject/section in the notification has a different vibrant colour
 */
function getSubjectColorTheme(subjectId: string, _index: number): {
  colorName: string;
  colorEmoji: string;
  hexPrimary: string;
  hexSecondary: string;
  gradientClass: string;
  borderClass: string;
  badgeBgClass: string;
  textAccentClass: string;
} {
  const theme = getRegistryTheme(subjectId);
  return {
    colorName: theme.colorName,
    colorEmoji: theme.colorEmoji,
    hexPrimary: theme.color,
    hexSecondary: theme.secondaryHex,
    gradientClass: theme.gradientClass,
    borderClass: theme.borderClass,
    badgeBgClass: theme.badgeBgClass,
    textAccentClass: theme.textAccentClass,
  };
}

export function playCustomMorningNotificationSound(
  _soundType: MorningSoundType = 'zenith-symphony'
): void {
  // Intentionally do NOT play custom synthesized beeps.
  // Study notifications use the device's default OS notification sound only (silent: false).
}

/**
 * Backward-compatible no-op alias (no custom notification chimes)
 */
export function playGentleStudyChime(): void {
  // No custom synthesized chime; device default notification sound handles alerts.
}

/**
 * Builds the comprehensive, Section-Wise, Multi-Colour Morning Notification Payload
 */
export function buildSectionWiseMorningPayload(
  profile: Profile,
  language: LanguageMode = 'en'
): MorningNotificationPayload {
  const stats = getOverallStats(profile);
  const daysLeft = getDaysUntilFirstPaper(profile.firstPaperDate);
  const streakCount = profile.streak?.count ?? 0;
  const focusItems = getTodaysFocus(profile);
  const chPrefix = getLocalizedChapterPrefix(language);

  const now = new Date();
  const cycleDate = new Date(now);
  if (now.getHours() < 5) {
    cycleDate.setDate(cycleDate.getDate() - 1);
  }
  const year = cycleDate.getFullYear();
  const month = String(cycleDate.getMonth() + 1).padStart(2, '0');
  const day = String(cycleDate.getDate()).padStart(2, '0');
  const cycleDateKey = `${year}-${month}-${day}`;

  const cycleDateFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const sectionTargets: SectionTargetCard[] = focusItems.map((item, idx) => {
    const colorTheme = getSubjectColorTheme(item.subjectId, idx);
    const subjectPace = stats.paces.find((p) => p.subjectId === item.subjectId);
    const localizedSubName = getLocalizedSubjectName(item.subjectId, item.subjectName, language);
    const localizedSecName = getLocalizedGroupName(
      item.groupName,
      language
    );
    const localizedChName = getLocalizedChapterName(
      item.chapterId,
      item.chapterName,
      language
    );

    return {
      subjectId: item.subjectId,
      subjectCode: item.subjectCode,
      subjectName: localizedSubName,
      sectionName: localizedSecName || 'Core Syllabus Section',
      chapterId: item.chapterId,
      chapterNo: item.chapterNo,
      chapterPrefix: chPrefix,
      chapterName: localizedChName,
      nextStageKey: item.nextStage,
      nextStageLabel: item.stageLabel,
      completedStagesCount: item.completedStagesCount,
      totalStagesCount: item.totalStagesCount,
      highYield: Boolean(item.highYield),
      priorityZone: item.priorityZone,
      subjectPercentComplete: subjectPace?.percentComplete || 0,
      stagesPerDayNeeded: subjectPace?.stagesPerDayNeeded || 0.5,
      ...colorTheme,
    };
  });

  const topTarget1 = sectionTargets[0];
  const topTarget2 = sectionTargets[1] || sectionTargets[0];
  const topTarget3 = sectionTargets[2] || sectionTargets[0];

  const scheduleSlots: ScheduleSlotItem[] = [
    {
      slotId: 'dawn-block',
      timeRange: 'Priority Session',
      title: '🌅 Section 1: High-Yield Concept & NCERT Mastery',
      subtitle: 'Peak Brain Retention Slot',
      taskSummary: topTarget1
        ? `${topTarget1.subjectName} (${topTarget1.sectionName}) — ${topTarget1.chapterPrefix} ${topTarget1.chapterNo}: ${topTarget1.chapterName} [${topTarget1.nextStageLabel}]`
        : 'Read High-Yield NCERT Concepts & Highlight Key Definitions',
      badge: 'Priority #1',
      gradientClass: 'from-amber-500/25 via-orange-500/15 to-rose-500/20',
      borderClass: 'border-amber-400/60',
      textClass: 'text-amber-300',
    },
    {
      slotId: 'practice-block',
      timeRange: 'Afternoon Sprint',
      title: '⚡ Section 2: Problem Solving, Theorems & Reference Practice',
      subtitle: 'Application & Analytical Slot',
      taskSummary: topTarget2
        ? `${topTarget2.subjectName} (${topTarget2.sectionName}) — ${topTarget2.chapterPrefix} ${topTarget2.chapterNo}: ${topTarget2.chapterName} [${topTarget2.nextStageLabel}]`
        : 'Solve Extra Concept Questions, Derivations & Numericals',
      badge: 'Priority #2',
      gradientClass: 'from-cyan-500/25 via-sky-500/15 to-indigo-500/20',
      borderClass: 'border-cyan-400/60',
      textClass: 'text-cyan-300',
    },
    {
      slotId: 'pyq-block',
      timeRange: 'Evening Revision',
      title: '🎯 Section 3: Board PYQs, CBQs & Daily Target Wrap-Up',
      subtitle: `Target Pace: ${stats.dailyTotalStageGoal} Stages / Day (${profile.dailyHourGoal || 4} Hrs)`,
      taskSummary: topTarget3
        ? `${topTarget3.subjectName} (${topTarget3.sectionName}) — ${topTarget3.chapterPrefix} ${topTarget3.chapterNo}: ${topTarget3.chapterName} [${topTarget3.nextStageLabel}]`
        : 'Complete Past 10-Year CBSE Board PYQs & Self-Evaluation Worksheet',
      badge: 'Board Lock-In',
      gradientClass: 'from-emerald-500/25 via-teal-500/15 to-cyan-500/20',
      borderClass: 'border-emerald-400/60',
      textClass: 'text-emerald-300',
    },
  ];

  const soundType: MorningSoundType =
    profile.notificationSettings?.soundType || 'zenith-symphony';
  const soundObj =
    MORNING_SOUND_OPTIONS.find((s) => s.id === soundType) || MORNING_SOUND_OPTIONS[0];

  return {
    id: 'notif_' + Date.now(),
    triggeredAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    studentName: profile.name || 'Class 10 Scholar',
    cycleDateKey,
    cycleDateFormatted,
    reminderTime: profile.notificationSettings?.morningReminderTime || '05:00',
    daysLeft,
    firstPaperDate: profile.firstPaperDate,
    streakCount,
    overallPercent: stats.overallPercent,
    targetPercentage: profile.targetPercentage || 95,
    dailyHourGoal: profile.dailyHourGoal || 4,
    dailyStageGoal: stats.dailyTotalStageGoal,
    stagesRemaining: stats.stagesRemaining,
    soundType,
    soundName: soundObj.name,
    sectionTargets,
    scheduleSlots,
  };
}

/**
 * Generates an eye-catching Exam Days Countdown Banner Image via HTML5 Canvas:
 * - Lush green scenic backdrop when exams are far away
 * - Red & Danger mode when exams are closer
 * - Displays ONLY remaining exam days in very bold, expressive handwriting
 */
export async function generateExamCountdownBannerDataUrl(
  daysLeft: number,
  firstPaperDate?: string
): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  try {
    await waitForHandwritingFontsReady(420);
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    drawExamCountdownScene(ctx, 0, 0, 640, 320, daysLeft, {
      firstPaperDate,
      compact: false,
      pulsePhase: 0.72,
      cornerRadius: 0,
    });

    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return undefined;
  }
}

/**
 * Dispatches a native Web Notification to the student's operating system / device
 * showing ONLY how many days remain for the exam + a single "🎯 View Your Target" button.
 */
export async function showStudyNotification(
  title: string,
  options: NotificationOptions & { image?: string; renotify?: boolean; vibrate?: number[] } = {}
): Promise<boolean> {
  if (!isNotificationSupported()) {
    return false;
  }

  let perm = getNotificationPermission();
  if (perm === 'default') {
    perm = await requestNotificationPermission();
  }
  if (perm !== 'granted') {
    return false;
  }

  const slotKey =
    typeof options?.data?.slotKey === 'string' && options.data.slotKey
      ? options.data.slotKey
      : '';
  const targetQuery = slotKey
    ? `?action=open-targets&slot=${encodeURIComponent(slotKey)}`
    : '?action=open-targets';
  const homeTargetUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? new URL(getAppAssetUrl(targetQuery), window.location.origin).href
      : getAppAssetUrl(targetQuery);

  const absIconUrl = getAbsoluteAssetUrl('logo.png');
  const baseOptions: any = {
    icon: absIconUrl,
    badge: absIconUrl,
    tag: options?.tag || `goalbeam-alert-${Date.now()}`,
    renotify: typeof options?.renotify === 'boolean' ? options.renotify : !slotKey,
    requireInteraction: false,
    silent: false,
    vibrate: [180, 80, 180],
    ...options,
    data: {
      ...(options?.data || {}),
      url: homeTargetUrl,
      action: 'open-targets',
      slotKey,
    },
    actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
  };
  if (options?.icon && !/^https?:\/\//i.test(options.icon) && !options.icon.startsWith('data:')) {
    baseOptions.icon = getAbsoluteAssetUrl(options.icon);
  }

  // 1. Dispatch cleanly once via active Service Worker (Mobile drawer + Desktop notification tray)
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const effectiveReg = await ensureActiveNotificationSW(4500);
      if (effectiveReg && effectiveReg.active && typeof effectiveReg.showNotification === 'function') {
        try {
          await effectiveReg.showNotification(title, baseOptions);
          return true;
        } catch (showErr) {
          // Retry without large image / extended fields if browser rejects them
          const { image: _img, actions: _act, ...minimalSwOptions } = baseOptions;
          try {
            await effectiveReg.showNotification(title, {
              ...minimalSwOptions,
              actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
            });
            return true;
          } catch {
            try {
              await effectiveReg.showNotification(title, minimalSwOptions);
              return true;
            } catch {
              try {
                await effectiveReg.showNotification(title, {
                  body: baseOptions.body,
                  icon: absIconUrl,
                  tag: baseOptions.tag,
                  silent: false,
                  data: baseOptions.data,
                });
                return true;
              } catch {
                console.warn('Service Worker showNotification fallback failed:', showErr);
              }
            }
          }
        }
      }
    } catch (swErr) {
      console.warn('Service Worker showNotification attempt:', swErr);
    }
  }

  // 2. Desktop Window Notification fallback (omit actions/vibrate/image which throw TypeError in non-SW constructors)
  try {
    const windowOptions: NotificationOptions = {
      body: baseOptions.body,
      icon: absIconUrl,
      badge: absIconUrl,
      tag: baseOptions.tag,
      requireInteraction: false,
      silent: false,
    };
    const notification = new Notification(title, windowOptions);
    notification.onclick = () => {
      try {
        if (slotKey) {
          void markNotificationSlotFired(slotKey);
        }
        window.focus();
        window.dispatchEvent(
          new CustomEvent('goalbeam:open-targets', { detail: { slotKey } })
        );
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('goalbeam-notif-channel');
          bc.postMessage({
            type: 'AURA_NOTIFICATION_CLICKED',
            action: 'open-targets',
            url: homeTargetUrl,
            slotKey,
            timestamp: Date.now(),
          });
          bc.close();
        }
      } catch {}
      notification.close();
    };
    return true;
  } catch (err) {
    console.warn('Native notification fallback skipped:', err);
    return false;
  }
}

/**
 * Fires the Exam Countdown Notification:
 * - Sends ONLY how many days are remaining (never full chapter targets)
 * - Uses bold handwriting banner themed Red/Danger when closer or Scenic Green when far
 * - Uses Default Device Notification Sound only (no custom synthesized tones)
 * - Only offers "🎯 View Your Target" which opens the website/app directly
 */
export async function sendMorningStudyReminder(
  profile: Profile,
  language: LanguageMode = 'en',
  showInAppModal: boolean = false,
  previewMode: 'screens' | 'targets' = 'targets',
  options?: { bypassInactivityPause?: boolean; slotTag?: string; slotKey?: string }
): Promise<MorningNotificationPayload> {
  if (!showInAppModal && !options?.bypassInactivityPause && isNotificationsPausedForInactivity()) {
    return buildSectionWiseMorningPayload(profile, language);
  }

  const isSilentVideoScreenPreview = showInAppModal && previewMode === 'screens';

  // Request permission immediately as the first await (keeps user gesture alive)
  let permission = getNotificationPermission();
  if (!isSilentVideoScreenPreview && permission === 'default') {
    permission = await requestNotificationPermission().catch(() => 'default' as NotificationPermission);
  }

  const payload = buildSectionWiseMorningPayload(profile, language);
  payload.permission = permission;
  payload.sentToDevice = false;
  if (showInAppModal) {
    payload.previewMode = previewMode;
  }

  if (showInAppModal && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MorningNotificationPayload>(MORNING_NOTIFICATION_EVENT, {
        detail: payload,
      })
    );
  }

  if (isSilentVideoScreenPreview) {
    return payload;
  }

  const { title: notifTitle, body: notifBody } = buildExamDaysNotificationCopy(
    payload.daysLeft,
    payload.firstPaperDate
  );

  const bannerImage = await generateExamCountdownBannerDataUrl(
    payload.daysLeft,
    payload.firstPaperDate
  );

  const scheduledSlotKey = options?.slotKey || '';
  const uniqueTag =
    options?.slotTag ||
    (scheduledSlotKey
      ? `goalbeam-daily-${scheduledSlotKey}`
      : `goalbeam-manual-${payload.cycleDateKey}-${Date.now()}`);
  const sent = await showStudyNotification(notifTitle, {
    body: notifBody,
    icon: getAbsoluteAssetUrl('logo.png'),
    image: bannerImage,
    tag: uniqueTag,
    renotify: !scheduledSlotKey,
    silent: false,
    data: scheduledSlotKey ? { slotKey: scheduledSlotKey } : undefined,
  });

  payload.sentToDevice = sent;
  payload.permission = getNotificationPermission();

  await syncDailyNotificationScheduleToSW(profile, language);

  return payload;
}

// Compulsory daily notification schedule: 5:00 AM, 12:00 PM, 4:00 PM, 8:00 PM
export const DAILY_NOTIFICATION_SLOTS = [
  { id: '0500', hour: 5, minute: 0, label: '5:00 AM' },
  { id: '1200', hour: 12, minute: 0, label: '12:00 PM' },
  { id: '1600', hour: 16, minute: 0, label: '4:00 PM' },
  { id: '2000', hour: 20, minute: 0, label: '8:00 PM' },
] as const;

const LEGACY_SLOT_TIME_MAP: Record<string, { hour: number; minute: number }> = {
  '05am': { hour: 5, minute: 0 },
  '12pm': { hour: 12, minute: 0 },
  '04pm': { hour: 16, minute: 0 },
  '08pm': { hour: 20, minute: 0 },
  '09pm': { hour: 21, minute: 0 },
};

export function parseSlotKey(key: string): { dateStr: string; hour: number; minute: number; total: number } | null {
  if (!key || typeof key !== 'string') return null;
  const trimmed = key.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})-(?:custom-)?(.+)$/);
  if (!match) return null;
  const dateStr = match[1];
  const suffix = match[2];

  if (/^\d{4}$/.test(suffix)) {
    const hour = parseInt(suffix.slice(0, 2), 10);
    const minute = parseInt(suffix.slice(2, 4), 10);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { dateStr, hour, minute, total: hour * 60 + minute };
    }
    return null;
  }

  const legacy = LEGACY_SLOT_TIME_MAP[suffix.toLowerCase()];
  if (legacy) {
    return { dateStr, hour: legacy.hour, minute: legacy.minute, total: legacy.hour * 60 + legacy.minute };
  }
  return null;
}

export function compareSlotKeys(a: string, b: string): number {
  const pa = parseSlotKey(a);
  const pb = parseSlotKey(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  if (pa.dateStr !== pb.dateStr) {
    return pa.dateStr < pb.dateStr ? -1 : 1;
  }
  if (pa.total !== pb.total) {
    return pa.total < pb.total ? -1 : 1;
  }
  return 0;
}

export function pickLatestSlotKey(a: string, b: string): string {
  if (!a) return b || '';
  if (!b) return a || '';
  return compareSlotKeys(a, b) >= 0 ? a : b;
}

export const FIRED_SLOTS_STORAGE_KEY = 'zenith_fired_notification_slot';
export const DAILY_COUNTDOWN_TOAST_EVENT = 'goalbeam:daily-countdown-toast';
const DAILY_COUNTDOWN_SHOWN_KEY = 'goalbeam_daily_countdown_toast_slot';
let isCheckingMorningReminder = false;

function getEffectiveDailySlots(customReminderTime?: string): Array<{ id: string; hour: number; minute: number; total: number }> {
  const map = new Map<number, { id: string; hour: number; minute: number; total: number }>();
  for (const slot of DAILY_NOTIFICATION_SLOTS) {
    const total = slot.hour * 60 + slot.minute;
    map.set(total, { id: slot.id, hour: slot.hour, minute: slot.minute, total });
  }
  if (customReminderTime && typeof customReminderTime === 'string') {
    const match = customReminderTime.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (match) {
      const hour = Number(match[1]);
      const minute = Number(match[2]);
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        const total = hour * 60 + minute;
        if (!map.has(total)) {
          const id = `custom-${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}`;
          map.set(total, { id, hour, minute, total });
        }
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.total - b.total);
}

export function getLocalFiredNotificationSlot(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(FIRED_SLOTS_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function getActiveDailySlotKey(customReminderTime?: string, now: Date = new Date()): string | null {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  const nowTotalMinutes = now.getHours() * 60 + now.getMinutes();

  const slots = getEffectiveDailySlots(customReminderTime);
  let activeSlot: { id: string; hour: number; minute: number; total: number } | null = null;
  for (const slot of slots) {
    if (nowTotalMinutes >= slot.total) {
      activeSlot = slot;
    }
  }
  if (!activeSlot) return null;
  return `${todayStr}-${activeSlot.id}`;
}

/**
 * Periodic & Wake-Up check: sends daily exam countdown notifications compulsorily at:
 * 5:00 AM, 12:00 PM, 4:00 PM, and 8:00 PM (plus any custom reminder time if distinct).
 * Uses an in-flight mutex, chronological slot comparison, and bidirectional Service Worker
 * sync so clicking "View Your Target" or reloading NEVER re-fires the same slot in a loop.
 */
export async function checkAndTriggerMorningReminder(
  profile: Profile,
  onReminderSent: (dateKey: string, payload: MorningNotificationPayload) => void,
  language: LanguageMode = 'en'
): Promise<boolean> {
  if (isCheckingMorningReminder) return false;
  isCheckingMorningReminder = true;

  try {
    const settings = profile.notificationSettings;
    const isEnabled = settings ? settings.enabled !== false : true;
    if (!isEnabled) return false;
    if (isNotificationsPausedForInactivity()) return false;

    const slotKey = getActiveDailySlotKey(settings?.morningReminderTime);
    if (!slotKey) {
      return false;
    }

    // Pull the latest fired slot from the Service Worker first so background push/periodicsync
    // deliveries are immediately reflected in localStorage and NEVER re-fired when opening the app
    const swSlotKey = await getSwLastFiredSlot(350);
    const localSlotKey = getLocalFiredNotificationSlot();
    const knownLatestSlot = pickLatestSlotKey(localSlotKey, swSlotKey);
    if (knownLatestSlot && knownLatestSlot !== localSlotKey && typeof window !== 'undefined') {
      try {
        localStorage.setItem(FIRED_SLOTS_STORAGE_KEY, knownLatestSlot);
      } catch {}
    }

    // Emit a lightweight in-app countdown reminder once per daily slot when the app is open
    if (typeof window !== 'undefined') {
      try {
        const lastToastSlot = localStorage.getItem(DAILY_COUNTDOWN_SHOWN_KEY) || '';
        const shouldShowToast =
          compareSlotKeys(slotKey, lastToastSlot) > 0 &&
          (!knownLatestSlot || compareSlotKeys(slotKey, knownLatestSlot) > 0);
        if (shouldShowToast) {
          const previewDays = getDaysUntilFirstPaper(profile.firstPaperDate);
          const copy = buildExamDaysNotificationCopy(previewDays, profile.firstPaperDate);
          localStorage.setItem(DAILY_COUNTDOWN_SHOWN_KEY, slotKey);
          window.dispatchEvent(
            new CustomEvent(DAILY_COUNTDOWN_TOAST_EVENT, {
              detail: {
                slotKey,
                daysLeft: previewDays,
                title: copy.title,
                body: copy.body,
              },
            })
          );
        }
      } catch {
        // Ignore storage/event issues
      }
    }

    // Never consume the OS notification slot before permission is actually granted on THIS device
    if (getNotificationPermission() !== 'granted') {
      return false;
    }

    // Chronological check across BOTH localStorage and Service Worker state
    if (knownLatestSlot && compareSlotKeys(slotKey, knownLatestSlot) <= 0) {
      return false;
    }

    // Atomically reserve the slot BEFORE dispatching so overlapping focus/visibility/timer events
    // cannot trigger a duplicate alert
    const previousSlot = localSlotKey;
    try {
      localStorage.setItem(FIRED_SLOTS_STORAGE_KEY, slotKey);
      localStorage.setItem(DAILY_COUNTDOWN_SHOWN_KEY, slotKey);
    } catch {}

    const payload = await sendMorningStudyReminder(profile, language, false, 'targets', {
      slotTag: `goalbeam-daily-${slotKey}`,
      slotKey,
    });
    if (!payload.sentToDevice) {
      // Restore previous slot only if dispatch genuinely failed
      try {
        if (previousSlot) {
          localStorage.setItem(FIRED_SLOTS_STORAGE_KEY, previousSlot);
        } else {
          localStorage.removeItem(FIRED_SLOTS_STORAGE_KEY);
        }
      } catch {}
      return false;
    }

    await markNotificationSlotFired(slotKey);
    await syncDailyNotificationScheduleToSW(profile, language);
    onReminderSent(slotKey, payload);
    return true;
  } finally {
    isCheckingMorningReminder = false;
  }
}
