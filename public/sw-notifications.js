// Notification & Daily Device Schedule Handler imported by Service Worker
const NOTIF_CONFIG_CACHE = 'goalbeam-daily-notif-config-v1';
const NOTIF_CONFIG_KEY = '/__goalbeam_notif_config__';

self.addEventListener('install', () => {
  if (typeof self.skipWaiting === 'function') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  if (self.clients && typeof self.clients.claim === 'function') {
    event.waitUntil(self.clients.claim());
  }
});

const DAILY_SLOTS = [
  { id: '05am', hour: 5, minute: 0 },
  { id: '12pm', hour: 12, minute: 0 },
  { id: '04pm', hour: 16, minute: 0 },
  { id: '09pm', hour: 21, minute: 0 },
];

function resolveSwAssetUrl(path, fallbackPath) {
  const scope =
    (self.registration && self.registration.scope) ||
    (self.location ? `${self.location.origin}/` : '/');
  try {
    return new URL(path || fallbackPath, scope).href;
  } catch {
    return fallbackPath;
  }
}

async function saveNotifConfig(config) {
  try {
    const cache = await caches.open(NOTIF_CONFIG_CACHE);
    await cache.put(
      NOTIF_CONFIG_KEY,
      new Response(JSON.stringify(config), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // Ignore storage errors inside restricted environments
  }
}

async function readNotifConfig() {
  try {
    const cache = await caches.open(NOTIF_CONFIG_CACHE);
    const res = await cache.match(NOTIF_CONFIG_KEY);
    if (!res) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function parseReminderMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return { hour, minute, total: hour * 60 + minute };
}

function getEffectiveDailySlots(customReminderTime) {
  const map = new Map();
  for (const slot of DAILY_SLOTS) {
    map.set(slot.hour * 60 + slot.minute, {
      id: slot.id,
      hour: slot.hour,
      minute: slot.minute,
      total: slot.hour * 60 + slot.minute,
    });
  }
  const parsedCustom = parseReminderMinutes(customReminderTime);
  if (parsedCustom && !map.has(parsedCustom.total)) {
    const customId = `custom-${String(parsedCustom.hour).padStart(2, '0')}${String(parsedCustom.minute).padStart(2, '0')}`;
    map.set(parsedCustom.total, {
      id: customId,
      hour: parsedCustom.hour,
      minute: parsedCustom.minute,
      total: parsedCustom.total,
    });
  }
  return Array.from(map.values()).sort((a, b) => a.total - b.total);
}

function getCurrentSlotKey(customReminderTime) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const slots = getEffectiveDailySlots(customReminderTime);
  let active = null;
  for (const slot of slots) {
    if (nowMin >= slot.total) {
      active = slot;
    }
  }
  if (!active) return null;
  return `${todayStr}-${active.id}`;
}

function computeDaysRemainingInclusive(firstPaperDateStr) {
  if (!firstPaperDateStr || typeof firstPaperDateStr !== 'string') return null;
  const parts = firstPaperDateStr.trim().split(/[/.-]/);
  if (parts.length !== 3) return null;
  const isIsoOrder = parts[0].length === 4;
  const targetDay = parseInt(isIsoOrder ? parts[2] : parts[0], 10);
  const targetMonth = parseInt(parts[1], 10) - 1;
  const targetYear = parseInt(isIsoOrder ? parts[0] : parts[2], 10);
  if (Number.isNaN(targetDay) || Number.isNaN(targetMonth) || Number.isNaN(targetYear)) return null;

  const now = new Date();
  const activeDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < 5) {
    activeDay.setDate(activeDay.getDate() - 1);
  }
  const activeUTC = Date.UTC(activeDay.getFullYear(), activeDay.getMonth(), activeDay.getDate());
  const targetUTC = Date.UTC(targetYear, targetMonth, targetDay);
  if (targetUTC < activeUTC) return 0;
  return Math.round((targetUTC - activeUTC) / (1000 * 60 * 60 * 24)) + 1;
}

function buildSwCountdownCopy(daysLeftRaw, firstPaperDate) {
  const daysLeft = Math.max(0, Math.round(Number.isFinite(daysLeftRaw) ? daysLeftRaw : 0));
  const dateSuffix = firstPaperDate ? ` (${firstPaperDate})` : '';
  if (daysLeft === 0) {
    return {
      title: '🔥 Board Exam Starts Today!',
      body: `Today is your 1st Board Exam${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }
  if (daysLeft === 1) {
    return {
      title: '🚨 1 Day Remaining for Exam!',
      body: `Final 24 hours before your 1st Board Paper${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }
  if (daysLeft <= 14) {
    return {
      title: `🚨 ${daysLeft} Days Remaining for Exam!`,
      body: `Board exam alert: ${daysLeft} days left until your 1st Board Paper${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }
  if (daysLeft < 30) {
    return {
      title: `⏳ ${daysLeft} Days Remaining for Exam`,
      body: `${daysLeft} days left for your CBSE Class 10 Board Exam${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }
  return {
    title: `🌿 ${daysLeft} Days Remaining for Exam`,
    body: `${daysLeft} days left for your CBSE Class 10 Board Exam${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
  };
}

async function showSafeNotification(title, options) {
  if (!self.registration || !self.registration.showNotification) return false;
  try {
    await self.registration.showNotification(title, options);
    return true;
  } catch {
    // Retry without image if browser rejects large/data-URI notification images
    const { image: _img, actions: _act, ...noImageOptions } = options || {};
    try {
      await self.registration.showNotification(title, {
        ...noImageOptions,
        actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
      });
      return true;
    } catch {
      try {
        await self.registration.showNotification(title, noImageOptions);
        return true;
      } catch {
        try {
          await self.registration.showNotification(title, {
            body: (options && options.body) || 'Tap to open Goalbeam and view your target.',
            icon: (options && options.icon) || resolveSwAssetUrl('logo.png', '/logo.png'),
            tag: (options && options.tag) || `goalbeam-daily-${Date.now()}`,
            silent: false,
            data: options && options.data ? options.data : undefined,
          });
          return true;
        } catch {
          return false;
        }
      }
    }
  }
}

function getTargetHomeUrl(customUrl) {
  const scope =
    (self.registration && self.registration.scope) ||
    (self.location ? `${self.location.origin}/` : '/');
  const fallback = (() => {
    try {
      return new URL('?action=open-targets', scope).href;
    } catch {
      return '/?action=open-targets';
    }
  })();

  if (customUrl && typeof customUrl === 'string') {
    try {
      const parsed = new URL(customUrl, scope);
      if (self.location && parsed.origin !== self.location.origin) {
        return fallback;
      }
      if (!parsed.searchParams.get('action')) {
        parsed.searchParams.set('action', 'open-targets');
      }
      return parsed.href;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

async function dispatchScheduledDeviceNotificationIfDue() {
  const cfg = await readNotifConfig();
  if (!cfg || !cfg.enabled || cfg.paused) return false;
  if (
    typeof Notification !== 'undefined' &&
    typeof Notification.permission === 'string' &&
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  const slotKey = getCurrentSlotKey(cfg.morningReminderTime);
  if (!slotKey || cfg.lastFiredSlotKey === slotKey) return false;

  // Always compute fresh days remaining at fire time so next-day background notifications stay accurate
  const freshDaysLeft = computeDaysRemainingInclusive(cfg.firstPaperDate);
  const copy =
    freshDaysLeft !== null
      ? buildSwCountdownCopy(freshDaysLeft, cfg.firstPaperDate)
      : {
          title: cfg.title || '⏳ Board Exam Countdown',
          body: cfg.body || 'Tap "View Your Target" to open Goalbeam.',
        };

  // Only attach cached banner image if it matches today's computed daysLeft
  const imageMatchesToday =
    Boolean(cfg.image) &&
    (freshDaysLeft === null || cfg.imageDaysLeft === freshDaysLeft);

  const targetUrl = getTargetHomeUrl(cfg.targetUrl);
  const notifOptions = {
    body: copy.body,
    icon: resolveSwAssetUrl(cfg.icon, '/logo.png'),
    badge: resolveSwAssetUrl(cfg.badge, '/logo.png'),
    // Unique per-slot tag prevents OS from silently collapsing a new day's alert into an old notification
    tag: `goalbeam-daily-${slotKey}`,
    renotify: true,
    requireInteraction: false,
    silent: false,
    vibrate: [140, 60, 140],
    data: {
      url: targetUrl,
      action: 'open-targets',
      slotKey,
      daysLeft: freshDaysLeft,
    },
    actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
  };
  if (imageMatchesToday) {
    notifOptions.image = cfg.image;
  }

  const shown = await showSafeNotification(copy.title, notifOptions);
  if (shown) {
    cfg.lastFiredSlotKey = slotKey;
    cfg.lastFiredAt = Date.now();
    await saveNotifConfig(cfg);
  }
  return shown;
}

self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SHOW_DEVICE_NOTIFICATION') {
    const { title, options } = event.data;
    const targetUrl = getTargetHomeUrl(options && options.data && options.data.url);
    const mergedOptions = {
      tag: (options && options.tag) || `goalbeam-alert-${Date.now()}`,
      renotify: true,
      requireInteraction: false,
      silent: false,
      vibrate: [120, 60, 120],
      ...options,
      icon: resolveSwAssetUrl(options && options.icon, '/logo.png'),
      badge: resolveSwAssetUrl(options && options.badge, '/logo.png'),
      data: {
        ...(options && options.data ? options.data : {}),
        url: targetUrl,
        action: 'open-targets',
      },
      actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
    };
    event.waitUntil(showSafeNotification(title || '⏳ Board Exam Countdown', mergedOptions));
    return;
  }

  if (event.data.type === 'SYNC_DAILY_NOTIFICATION_CONFIG' && event.data.config) {
    event.waitUntil(
      (async () => {
        const existing = await readNotifConfig();
        const incoming = event.data.config;
        const incomingSlot = typeof incoming.lastFiredSlotKey === 'string' ? incoming.lastFiredSlotKey : '';
        const existingSlot = existing && typeof existing.lastFiredSlotKey === 'string' ? existing.lastFiredSlotKey : '';
        const mergedSlot = incomingSlot >= existingSlot ? incomingSlot : existingSlot;
        await saveNotifConfig({
          ...(existing || {}),
          ...incoming,
          lastFiredSlotKey: mergedSlot,
          syncedAt: Date.now(),
        });
      })()
    );
    return;
  }

  if (event.data.type === 'CHECK_SCHEDULED_NOTIF') {
    event.waitUntil(dispatchScheduledDeviceNotificationIfDue());
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'goalbeam-daily-target') {
    event.waitUntil(dispatchScheduledDeviceNotificationIfDue());
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'goalbeam-daily-target') {
    event.waitUntil(dispatchScheduledDeviceNotificationIfDue());
  }
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'open-targets';
  const notifData = (event.notification && event.notification.data) || {};
  const targetHomeUrl = getTargetHomeUrl(notifData.url);
  event.notification.close();

  if (action === 'dismiss') {
    return;
  }

  const clickPayload = {
    type: 'AURA_NOTIFICATION_CLICKED',
    action: 'open-targets',
    url: targetHomeUrl,
    timestamp: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('goalbeam-notif-channel');
      bc.postMessage(clickPayload);
      bc.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        const sameOriginClients = clientList.filter((client) => {
          try {
            return !self.location || new URL(client.url).origin === self.location.origin;
          } catch {
            return false;
          }
        });

        let targetClient = sameOriginClients.find((c) => c.focused) || sameOriginClients[0];
        if (targetClient) {
          let messaged = false;
          try {
            targetClient.postMessage(clickPayload);
            messaged = true;
          } catch {
            // Fall through to navigate if needed
          }

          let focused = false;
          if ('focus' in targetClient) {
            try {
              await targetClient.focus();
              focused = true;
            } catch {
              focused = false;
            }
          }

          // Navigate client directly to Home?action=open-targets if it wasn't already on Home or postMessage failed
          let onHomePath = false;
          try {
            const cUrl = new URL(targetClient.url);
            const tUrl = new URL(targetHomeUrl);
            onHomePath = cUrl.pathname === tUrl.pathname || cUrl.pathname === '/dashboard';
          } catch {
            onHomePath = false;
          }

          if ((!onHomePath || !messaged) && 'navigate' in targetClient) {
            try {
              await targetClient.navigate(targetHomeUrl);
            } catch {
              // If navigate fails, openWindow fallback below handles it if not focused
            }
          }

          if (focused) {
            return targetClient;
          }
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(targetHomeUrl);
        }
        return undefined;
      })
  );
});
