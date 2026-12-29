import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FEATURE_UPDATE_SNOOZE_MS,
  FEATURE_UPDATES_DISMISSED_KEY,
  FEATURE_UPDATES_SNOOZED_KEY,
  FEATURE_UPDATES_SYNC_EVENT,
  FeatureUpdateEntry,
  emitFeatureUpdatesSync,
  getActiveFeatureUpdates,
  isWithinFeatureUpdateToastWindow,
  loadDismissedFeatureUpdateIds,
  loadSnoozedFeatureUpdates,
  saveDismissedFeatureUpdateIds,
  saveSnoozedFeatureUpdates,
} from '../data/featureUpdates';

export function useFeatureUpdates() {
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    loadDismissedFeatureUpdateIds()
  );
  const [snoozedMap, setSnoozedMap] = useState<Record<string, number>>(() =>
    loadSnoozedFeatureUpdates()
  );
  const [remoteUpdates, setRemoteUpdates] = useState<FeatureUpdateEntry[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const refreshFromStorage = useCallback(() => {
    const now = Date.now();
    setNowTick(now);
    setDismissedIds(loadDismissedFeatureUpdateIds());
    setSnoozedMap(loadSnoozedFeatureUpdates(now));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSync = () => refreshFromStorage();
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === null ||
        e.key === FEATURE_UPDATES_DISMISSED_KEY ||
        e.key === FEATURE_UPDATES_SNOOZED_KEY
      ) {
        refreshFromStorage();
      }
    };

    window.addEventListener(FEATURE_UPDATES_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);

    // Periodically re-check 48-hour toaster window, snooze expiry, and update expiration timestamps
    const timer = window.setInterval(() => setNowTick(Date.now()), 60000);

    return () => {
      window.removeEventListener(FEATURE_UPDATES_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(timer);
    };
  }, [refreshFromStorage]);

  // Fetch live updates published after launch from /api/app-updates and merge into the unified feed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    void (async () => {
      try {
        const res = await fetch('/api/app-updates', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (Array.isArray(data?.updates) && !cancelled) {
          setRemoteUpdates(data.updates as FeatureUpdateEntry[]);
          setNowTick(Date.now());
        }
      } catch {
        // Offline or slow connection cleanly uses bundled FEATURE_UPDATES
      } finally {
        window.clearTimeout(timeoutId);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  // All active updates sorted newest-first with dates (visible in top What's New & Update History drawer)
  const activeUpdates = useMemo(
    () => getActiveFeatureUpdates(nowTick, remoteUpdates),
    [nowTick, remoteUpdates]
  );

  const dismissedSet = useMemo(() => new Set(dismissedIds), [dismissedIds]);

  const unreadUpdates = useMemo(
    () => activeUpdates.filter((u) => !dismissedSet.has(u.id)),
    [activeUpdates, dismissedSet]
  );

  const unreadCount = unreadUpdates.length;

  // Bottom-sliding toaster shows ONLY unread, non-snoozed updates added within the last 48 hours
  const nextToastUpdate: FeatureUpdateEntry | null = useMemo(() => {
    for (const entry of unreadUpdates) {
      if (!isWithinFeatureUpdateToastWindow(entry, nowTick)) {
        continue;
      }
      const snoozedUntil = snoozedMap[entry.id];
      if (typeof snoozedUntil === 'number' && snoozedUntil > nowTick) {
        continue;
      }
      return entry;
    }
    return null;
  }, [unreadUpdates, snoozedMap, nowTick]);

  const markAsRead = useCallback((id: string) => {
    if (!id) return;
    const nextDismissed = Array.from(new Set([...loadDismissedFeatureUpdateIds(), id]));
    saveDismissedFeatureUpdateIds(nextDismissed);

    const nextSnoozed = loadSnoozedFeatureUpdates();
    if (id in nextSnoozed) {
      delete nextSnoozed[id];
      saveSnoozedFeatureUpdates(nextSnoozed);
      setSnoozedMap(nextSnoozed);
    }

    setDismissedIds(nextDismissed);
    emitFeatureUpdatesSync();
  }, []);

  const markAllAsRead = useCallback(() => {
    const activeIds = activeUpdates.map((u) => u.id);
    const nextDismissed = Array.from(new Set([...loadDismissedFeatureUpdateIds(), ...activeIds]));
    saveDismissedFeatureUpdateIds(nextDismissed);
    saveSnoozedFeatureUpdates({});
    setDismissedIds(nextDismissed);
    setSnoozedMap({});
    emitFeatureUpdatesSync();
  }, [activeUpdates]);

  const snoozeUpdate = useCallback((id: string, durationMs = FEATURE_UPDATE_SNOOZE_MS) => {
    if (!id) return;
    const nextSnoozed = {
      ...loadSnoozedFeatureUpdates(),
      [id]: Date.now() + durationMs,
    };
    saveSnoozedFeatureUpdates(nextSnoozed);
    setSnoozedMap(nextSnoozed);
    setNowTick(Date.now());
    emitFeatureUpdatesSync();
  }, []);

  return {
    activeUpdates,
    dismissedSet,
    unreadUpdates,
    unreadCount,
    nextToastUpdate,
    markAsRead,
    markAllAsRead,
    snoozeUpdate,
  };
}
