import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FEATURE_UPDATE_SNOOZE_MS,
  FEATURE_UPDATES_DISMISSED_KEY,
  FEATURE_UPDATES_SNOOZED_KEY,
  FEATURE_UPDATES_SYNC_EVENT,
  FeatureUpdateEntry,
  emitFeatureUpdatesSync,
  getActiveFeatureUpdates,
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

    // Periodically re-check snooze expiry and update expiration timestamps
    const timer = window.setInterval(() => setNowTick(Date.now()), 60000);

    return () => {
      window.removeEventListener(FEATURE_UPDATES_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(timer);
    };
  }, [refreshFromStorage]);

  const activeUpdates = useMemo(() => getActiveFeatureUpdates(nowTick), [nowTick]);

  const dismissedSet = useMemo(() => new Set(dismissedIds), [dismissedIds]);

  const unreadUpdates = useMemo(
    () => activeUpdates.filter((u) => !dismissedSet.has(u.id)),
    [activeUpdates, dismissedSet]
  );

  const unreadCount = unreadUpdates.length;

  const nextToastUpdate: FeatureUpdateEntry | null = useMemo(() => {
    for (const entry of unreadUpdates) {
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
    const activeIds = getActiveFeatureUpdates().map((u) => u.id);
    const nextDismissed = Array.from(new Set([...loadDismissedFeatureUpdateIds(), ...activeIds]));
    saveDismissedFeatureUpdateIds(nextDismissed);
    saveSnoozedFeatureUpdates({});
    setDismissedIds(nextDismissed);
    setSnoozedMap({});
    emitFeatureUpdatesSync();
  }, []);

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
