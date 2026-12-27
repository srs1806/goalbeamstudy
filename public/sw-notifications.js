// Notification, Web Push & Daily Device Schedule Handler imported by Service Worker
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

// Compulsory daily exam countdown times: 5:00 AM, 12:00 PM, 4:00 PM, 8:00 PM
const DAILY_SLOTS = [
  { id: '0500', hour: 5, minute: 0 },
  { id: '1200', hour: 12, minute: 0 },
  { id: '1600', hour: 16, minute: 0 },
  { id: '2000', hour: 20, minute: 0 },
];

const LEGACY_SLOT_TIME_MAP = {
  '05am': { hour: 5, minute: 0 },
  '12pm': { hour: 12, minute: 0 },
  '04pm': { hour: 16, minute: 0 },
  '08pm': { hour: 20, minute: 0 },
  '09pm': { hour: 21, minute: 0 },
};

function parseSlotKey(key) {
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

function compareSlotKeys(a, b) {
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

function pickLatestSlotKey(a, b) {
  if (!a) return b || '';
  if (!b) return a || '';
  return compareSlotKeys(a, b) >= 0 ? a : b;
}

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

async function broadcastToClients(payload) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('goalbeam-notif-channel');
      bc.postMessage(payload);
      bc.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }

  try {
    if (self.clients && self.clients.matchAll) {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        try {
          client.postMessage(payload);
        } catch {
          // Ignore postMessage failure for detached client
        }
      }
    }
  } catch {
    // Ignore clients enumeration failure
  }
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
            renotify: false,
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

function getTargetHomeUrl(customUrl, slotKey) {
  const scope =
    (self.registration && self.registration.scope) ||
    (self.location ? `${self.location.origin}/` : '/');
  const buildFallback = () => {
    try {
      const url = new URL('?action=open-targets', scope);
      if (slotKey && typeof slotKey === 'string') {
        url.searchParams.set('slot', slotKey);
      }
      return url.href;
    } catch {
      const slotQuery = slotKey ? `&slot=${encodeURIComponent(slotKey)}` : '';
      return `/?action=open-targets${slotQuery}`;
    }
  };

  if (customUrl && typeof customUrl === 'string') {
    try {
      const parsed = new URL(customUrl, scope);
      if (self.location && parsed.origin !== self.location.origin) {
        return buildFallback();
      }
      if (!parsed.searchParams.get('action')) {
        parsed.searchParams.set('action', 'open-targets');
      }
      if (slotKey && typeof slotKey === 'string' && !parsed.searchParams.get('slot')) {
        parsed.searchParams.set('slot', slotKey);
      }
      return parsed.href;
    } catch {
      return buildFallback();
    }
  }
  return buildFallback();
}

async function markSlotDeliveredInSw(slotKey) {
  if (!slotKey || typeof slotKey !== 'string') return '';
  const existing = (await readNotifConfig()) || {};
  const mergedSlot = pickLatestSlotKey(existing.lastFiredSlotKey || '', slotKey);
  if (mergedSlot !== existing.lastFiredSlotKey) {
    existing.lastFiredSlotKey = mergedSlot;
    existing.lastFiredAt = Date.now();
    await saveNotifConfig(existing);
  }
  return mergedSlot;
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
  if (!slotKey) return false;
  if (cfg.lastFiredSlotKey && compareSlotKeys(slotKey, cfg.lastFiredSlotKey) <= 0) {
    return false;
  }

  // Always compute fresh days remaining at fire time so next-day background notifications stay accurate
  const freshDaysLeft = computeDaysRemainingInclusive(cfg.firstPaperDate);
  const copy =
    freshDaysLeft !== null
      ? buildSwCountdownCopy(freshDaysLeft, cfg.firstPaperDate)
      : {
          title: cfg.title || '⏳ Board Exam Countdown',
          body: cfg.body || 'Tap "View Your Target" to open Goalbeam.',
        };

  // Reserve slot BEFORE showing so simultaneous triggers cannot duplicate it
  cfg.lastFiredSlotKey = pickLatestSlotKey(cfg.lastFiredSlotKey || '', slotKey);
  cfg.lastFiredAt = Date.now();
  await saveNotifConfig(cfg);

  // Only attach cached banner image if it matches today's computed daysLeft
  const imageMatchesToday =
    Boolean(cfg.image) &&
    (freshDaysLeft === null || cfg.imageDaysLeft === freshDaysLeft);

  const targetUrl = getTargetHomeUrl(cfg.targetUrl, slotKey);
  const notifOptions = {
    body: copy.body,
    icon: resolveSwAssetUrl(cfg.icon, '/logo.png'),
    badge: resolveSwAssetUrl(cfg.badge, '/logo.png'),
    // Unique per-slot tag keeps each daily slot separate while preventing same-slot re-buzzing
    tag: `goalbeam-daily-${slotKey}`,
    renotify: false,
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
    await broadcastToClients({
      type: 'GOALBEAM_SLOT_DELIVERED',
      slotKey,
      timestamp: Date.now(),
    });
  }
  return shown;
}

// Handle real background Web Push notifications (delivers even when website/tab is completely closed)
self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      if (event.data) {
        try {
          data = event.data.json() || {};
        } catch {
          try {
            data = { body: event.data.text() };
          } catch {
            data = {};
          }
        }
      }

      const cfg = (await readNotifConfig()) || {};
      const slotKey = typeof data.slotKey === 'string' && data.slotKey ? data.slotKey : '';
      const isTest = Boolean(data.isTest);

      // Deduplicate scheduled daily push notifications against locally fired slot
      if (!isTest && slotKey && cfg.lastFiredSlotKey && compareSlotKeys(slotKey, cfg.lastFiredSlotKey) <= 0) {
        return;
      }

      if (!isTest && slotKey) {
        await markSlotDeliveredInSw(slotKey);
      }

      const freshDaysLeft =
        typeof data.daysLeft === 'number'
          ? data.daysLeft
          : computeDaysRemainingInclusive(data.firstPaperDate || cfg.firstPaperDate);
      const fallbackCopy =
        freshDaysLeft !== null
          ? buildSwCountdownCopy(freshDaysLeft, data.firstPaperDate || cfg.firstPaperDate)
          : {
              title: '⏳ Board Exam Countdown',
              body: 'Tap "View Your Target" to open Goalbeam.',
            };

      const title = typeof data.title === 'string' && data.title ? data.title : fallbackCopy.title;
      const body = typeof data.body === 'string' && data.body ? data.body : fallbackCopy.body;
      const targetUrl = getTargetHomeUrl(data.url || cfg.targetUrl, slotKey);

      const notifOptions = {
        body,
        icon: resolveSwAssetUrl(data.icon || cfg.icon, '/logo.png'),
        badge: resolveSwAssetUrl(data.badge || cfg.badge, '/logo.png'),
        tag: data.tag || (slotKey ? `goalbeam-daily-${slotKey}` : `goalbeam-push-${Date.now()}`),
        renotify: isTest,
        requireInteraction: false,
        silent: false,
        vibrate: [140, 60, 140],
        data: {
          url: targetUrl,
          action: 'open-targets',
          slotKey,
          daysLeft: freshDaysLeft,
          isTest,
        },
        actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
      };

      const imageMatchesToday =
        Boolean(cfg.image) &&
        (freshDaysLeft === null || cfg.imageDaysLeft === freshDaysLeft);
      if (imageMatchesToday) {
        notifOptions.image = cfg.image;
      }

      const shown = await showSafeNotification(title, notifOptions);
      if (shown && !isTest && slotKey) {
        await broadcastToClients({
          type: 'GOALBEAM_SLOT_DELIVERED',
          slotKey,
          timestamp: Date.now(),
        });
      }
    })()
  );
});

// Silently re-register push subscription if the browser rotates the endpoint
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cfg = (await readNotifConfig()) || {};
        if (!cfg.enabled || cfg.paused) return;
        const keyRes = await fetch('/api/push/public-key', { cache: 'no-store' });
        if (!keyRes.ok) return;
        const keyJson = await keyRes.json();
        if (!keyJson || typeof keyJson.publicKey !== 'string' || !keyJson.publicKey) return;

        const padding = '='.repeat((4 - (keyJson.publicKey.length % 4)) % 4);
        const base64 = (keyJson.publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
        const raw = atob(base64);
        const applicationServerKey = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) {
          applicationServerKey[i] = raw.charCodeAt(i);
        }

        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: newSub.toJSON(),
            enabled: cfg.enabled !== false,
            paused: Boolean(cfg.paused),
            firstPaperDate: cfg.firstPaperDate || '',
            morningReminderTime: cfg.morningReminderTime || '05:00',
            timezone: cfg.timezone || 'Asia/Kolkata',
            lastFiredSlotKey: cfg.lastFiredSlotKey || '',
          }),
        });
      } catch {
        // Will recover on next app open
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'GET_NOTIF_STATE') {
    const replyPort = event.ports && event.ports[0];
    event.waitUntil(
      (async () => {
        const existing = await readNotifConfig();
        const state = {
          lastFiredSlotKey: (existing && existing.lastFiredSlotKey) || '',
          lastFiredAt: (existing && existing.lastFiredAt) || 0,
        };
        if (replyPort) {
          replyPort.postMessage(state);
        } else if (event.source && event.source.postMessage) {
          event.source.postMessage({ type: 'GOALBEAM_NOTIF_STATE', ...state });
        }
      })()
    );
    return;
  }

  if (event.data.type === 'MARK_SLOT_FIRED' && typeof event.data.slotKey === 'string') {
    event.waitUntil(markSlotDeliveredInSw(event.data.slotKey));
    return;
  }

  if (event.data.type === 'SHOW_DEVICE_NOTIFICATION') {
    const { title, options } = event.data;
    const slotKey = (options && options.data && options.data.slotKey) || '';
    const targetUrl = getTargetHomeUrl(options && options.data && options.data.url, slotKey);
    const mergedOptions = {
      tag: (options && options.tag) || `goalbeam-alert-${Date.now()}`,
      renotify: options && typeof options.renotify === 'boolean' ? options.renotify : false,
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
        slotKey,
      },
      actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
    };
    event.waitUntil(
      (async () => {
        if (slotKey) {
          await markSlotDeliveredInSw(slotKey);
        }
        await showSafeNotification(title || '⏳ Board Exam Countdown', mergedOptions);
      })()
    );
    return;
  }

  if (event.data.type === 'SYNC_DAILY_NOTIFICATION_CONFIG' && event.data.config) {
    event.waitUntil(
      (async () => {
        const existing = await readNotifConfig();
        const incoming = event.data.config;
        const incomingSlot = typeof incoming.lastFiredSlotKey === 'string' ? incoming.lastFiredSlotKey : '';
        const existingSlot = existing && typeof existing.lastFiredSlotKey === 'string' ? existing.lastFiredSlotKey : '';
        const mergedSlot = pickLatestSlotKey(incomingSlot, existingSlot);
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
  const slotKey = typeof notifData.slotKey === 'string' ? notifData.slotKey : '';
  const targetHomeUrl = getTargetHomeUrl(notifData.url, slotKey);
  event.notification.close();

  if (action === 'dismiss') {
    return;
  }

  const clickPayload = {
    type: 'AURA_NOTIFICATION_CLICKED',
    action: 'open-targets',
    url: targetHomeUrl,
    slotKey,
    timestamp: Date.now(),
  };

  event.waitUntil(
    (async () => {
      // Persist the clicked slot immediately BEFORE focusing/opening the window so the page NEVER re-fires it
      if (slotKey) {
        await markSlotDeliveredInSw(slotKey);
      }

      await broadcastToClients(clickPayload);

      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      const sameOriginClients = clientList.filter((client) => {
        try {
          return !self.location || new URL(client.url).origin === self.location.origin;
        } catch {
          return false;
        }
      });

      const targetClient = sameOriginClients.find((c) => c.focused) || sameOriginClients[0];
      if (targetClient) {
        let focused = false;
        if ('focus' in targetClient) {
          try {
            await targetClient.focus();
            focused = true;
          } catch {
            focused = false;
          }
        }

        // Only navigate if the existing window is not already on the app root/dashboard
        let onHomePath = false;
        try {
          const cUrl = new URL(targetClient.url);
          const tUrl = new URL(targetHomeUrl);
          onHomePath = cUrl.pathname === tUrl.pathname || cUrl.pathname === '/dashboard';
        } catch {
          onHomePath = false;
        }

        if (!onHomePath && 'navigate' in targetClient) {
          try {
            await targetClient.navigate(targetHomeUrl);
          } catch {
            // Fall through cleanly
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
    })()
  );
});
