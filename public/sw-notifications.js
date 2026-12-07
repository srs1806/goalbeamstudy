// Notification & Daily Device Schedule Handler imported by Service Worker
const NOTIF_CONFIG_CACHE = 'goalbeam-daily-notif-config-v1';
const NOTIF_CONFIG_KEY = '/__goalbeam_notif_config__';

const DAILY_SLOTS = [
  { id: '05am', hour: 5, minute: 0 },
  { id: '12pm', hour: 12, minute: 0 },
  { id: '04pm', hour: 16, minute: 0 },
  { id: '09pm', hour: 21, minute: 0 },
];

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

async function dispatchScheduledDeviceNotificationIfDue() {
  const cfg = await readNotifConfig();
  if (!cfg || !cfg.enabled || cfg.paused) return;
  const slotKey = getCurrentSlotKey();
  if (!slotKey || cfg.lastFiredSlotKey === slotKey) return;

  cfg.lastFiredSlotKey = slotKey;
  await saveNotifConfig(cfg);

  if (self.registration && self.registration.showNotification) {
    await self.registration.showNotification(
      cfg.title || "🌅 Today's Study Target Ready",
      {
        body:
          cfg.body ||
          'Open Goalbeam to view today’s chapter targets and keep your streak going!',
        icon: cfg.icon || '/favicon-192x192.png',
        badge: cfg.badge || '/favicon.png',
        tag: 'zenith-today-target',
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [120, 60, 120],
        actions: [
          { action: 'mark_done', title: '✅ Mark Done' },
          { action: 'open-targets', title: "🎯 View Today's Target" },
        ],
      }
    );
  }
}

self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SHOW_DEVICE_NOTIFICATION') {
    const { title, options } = event.data;
    if (self.registration && self.registration.showNotification) {
      event.waitUntil(
        self.registration
          .showNotification(title, {
            icon: '/favicon-192x192.png',
            badge: '/favicon.png',
            tag: 'aura-daily-study-target',
            renotify: true,
            requireInteraction: true,
            silent: false,
            vibrate: [60],
            actions: [
              { action: 'mark_done', title: '✅ Mark Done' },
              { action: 'open-targets', title: "🎯 View Today's Target" },
            ],
            ...options,
          })
          .catch((err) => {
            console.error('SW showNotification error:', err);
          })
      );
    }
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
  const action = event.action;
  event.notification.close();

  if (action === 'dismiss') {
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'AURA_NOTIFICATION_CLICKED',
            action: action || 'open-targets',
            timestamp: Date.now(),
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/?action=' + encodeURIComponent(action || 'open-targets'));
      }
    })
  );
});
