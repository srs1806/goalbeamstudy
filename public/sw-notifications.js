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

function getCurrentSlotKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  let active = null;
  for (const slot of DAILY_SLOTS) {
    if (nowMin >= slot.hour * 60 + slot.minute) {
      active = slot;
    }
  }
  if (!active) return null;
  return `${todayStr}-${active.id}`;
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
            tag: (options && options.tag) || 'zenith-today-target',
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
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return false;
  const slotKey = getCurrentSlotKey();
  if (!slotKey || cfg.lastFiredSlotKey === slotKey) return false;

  const targetUrl = getTargetHomeUrl(cfg.targetUrl);
  const notifOptions = {
    body: cfg.body || 'Tap "View Your Target" to open Goalbeam.',
    icon: resolveSwAssetUrl(cfg.icon, '/logo.png'),
    badge: resolveSwAssetUrl(cfg.badge, '/logo.png'),
    tag: 'zenith-today-target',
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [140, 60, 140],
    data: {
      url: targetUrl,
      action: 'open-targets',
    },
    actions: [{ action: 'open-targets', title: '🎯 View Your Target' }],
  };
  if (cfg.image) {
    notifOptions.image = cfg.image;
  }

  const shown = await showSafeNotification(cfg.title || '⏳ Board Exam Countdown', notifOptions);
  if (shown) {
    cfg.lastFiredSlotKey = slotKey;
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
      tag: 'zenith-today-target',
      renotify: true,
      requireInteraction: true,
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
    event.waitUntil(saveNotifConfig(event.data.config));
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
