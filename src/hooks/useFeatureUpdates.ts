import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FEATURE_UPDATE_SNOOZE_MS,
  FEATURE_UPDATES_DISMISSED_KEY,
  FEATURE_UPDATES_SNOOZED_KEY,
  FEATURE_UPDATES_SYNC_EVENT,
  FeatureUpdateEntry,
  FeatureUpdateToastPayload,
  emitFeatureUpdatesSync,
  getActiveFeatureUpdates,
  getAllFeatureUpdates,
  isWithinFeatureUpdateToastWindow,
  loadDismissedFeatureUpdateIds,
  loadSnoozedFeatureUpdates,
  saveDismissedFeatureUpdateIds,
  saveSnoozedFeatureUpdates,
} from '../data/featureUpdates';

const REMOTE_REFRESH_MIN_INTERVAL_MS = 2 * 60 * 1000;

export function useFeatureUpdates() {
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    loadDismissedFeatureUpdateIds()
  );
  const [snoozedMap, setSnoozedMap] = useState<Record<string, number>>(() =>
    loadSnoozedFeatureUpdates()
  );
  const [remoteUpdates, setRemoteUpdates] = useState<FeatureUpdateEntry[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const lastRemoteFetchAtRef = useRef<number>(0);
  const activeFetchAbortRef = useRef<AbortController | null>(null);

  const refreshFromStorage = useCallback(() => {
    const now = Date.now();
    setNowTick(now);
    setDismissedIds(loadDismissedFeatureUpdateIds());
    setSnoozedMap(loadSnoozedFeatureUpdates(now));
  }, []);

  const fetchLiveUpdates = useCallback((force = false) => {
    if (typeof window === 'undefined') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const now = Date.now();
    if (!force && now - lastRemoteFetchAtRef.current < REMOTE_REFRESH_MIN_INTERVAL_MS) {
      return;
    }
    lastRemoteFetchAtRef.current = now;

    if (activeFetchAbortRef.current) {
      activeFetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeFetchAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    void (async () => {
      try {
        const res = await fetch('/api/app-updates', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok || controller.signal.aborted) return;
        const data = await res.json();
        if (Array.isArray(data?.updates) && !controller.signal.aborted) {
          setRemoteUpdates(data.updates as FeatureUpdateEntry[]);
          setNowTick(Date.now());
        }
      } catch {
        // Offline or slow connection cleanly uses bundled FEATURE_UPDATES
      } finally {
        window.clearTimeout(timeoutId);
        if (activeFetchAbortRef.current === controller) {
          activeFetchAbortRef.current = null;
        }
      }
    })();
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
    const handleFocusOrOnline = () => fetchLiveUpdates(false);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveUpdates(false);
      }
    };

    window.addEventListener(FEATURE_UPDATES_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocusOrOnline);
    window.addEventListener('online', handleFocusOrOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Fetch immediately on entry, then periodically tick 48h window & snooze expiry
    fetchLiveUpdates(true);
    const timer = window.setInterval(() => setNowTick(Date.now()), 60000);

    return () => {
      window.removeEventListener(FEATURE_UPDATES_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocusOrOnline);
      window.removeEventListener('online', handleFocusOrOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(timer);
      if (activeFetchAbortRef.current) {
        activeFetchAbortRef.current.abort();
        activeFetchAbortRef.current = null;
      }
    };
  }, [refreshFromStorage, fetchLiveUpdates]);

  // All updates from site history (local + live post-publish server updates), newest first with dates
  const historyUpdates = useMemo(
    () => getAllFeatureUpdates(remoteUpdates),
    [remoteUpdates]
  );

  // Non-expired active updates eligible for the 48-hour toaster
  const activeUpdates = useMemo(
    () => getActiveFeatureUpdates(nowTick, remoteUpdates),
    [nowTick, remoteUpdates]
  );

  const dismissedSet = useMemo(() => new Set(dismissedIds), [dismissedIds]);

  const unreadHistoryUpdates = useMemo(
    () => historyUpdates.filter((u) => !dismissedSet.has(u.id)),
    [historyUpdates, dismissedSet]
  );

  const unreadUpdates = useMemo(
    () => activeUpdates.filter((u) => !dismissedSet.has(u.id)),
    [activeUpdates, dismissedSet]
  );

  const unreadCount = unreadHistoryUpdates.length;

  // Bottom-right toaster shows ONLY unread, non-expired, non-snoozed updates added within the last 48 hours.
  // Major updates always appear separately; 2+ minor updates bundle cleanly into one card.
  const nextToastPayload: FeatureUpdateToastPayload | null = useMemo(() => {
    const eligible = unreadUpdates.filter((entry) => {
      if (!isWithinFeatureUpdateToastWindow(entry, nowTick)) return false;
      const snoozedUntil = snoozedMap[entry.id];
      if (typeof snoozedUntil === 'number' && snoozedUntil > nowTick) return false;
      return true;
    });

    if (eligible.length === 0) return null;

    const firstMajor = eligible.find((entry) => entry.importance !== 'minor');
    if (firstMajor) {
      return {
        kind: 'single',
        id: firstMajor.id,
        entry: firstMajor,
        ids: [firstMajor.id],
      };
    }

    const minorEntries = eligible.filter((entry) => entry.importance === 'minor');
    if (minorEntries.length === 1) {
      const only = minorEntries[0];
      return {
        kind: 'single',
        id: only.id,
        entry: only,
        ids: [only.id],
      };
    }

    const ids = minorEntries.map((entry) => entry.id);
    return {
      kind: 'group',
      id: `minor-group:${ids.join('|')}`,
      title: `${minorEntries.length} Small Updates & Polish`,
      addedAt: minorEntries[0].addedAt,
      entries: minorEntries,
      ids,
    };
  }, [unreadUpdates, snoozedMap, nowTick]);

  const nextToastUpdate: FeatureUpdateEntry | null =
    nextToastPayload?.kind === 'single' ? nextToastPayload.entry : null;

  const markManyAsRead = useCallback((ids: string[]) => {
    const validIds = ids.filter((id) => typeof id === 'string' && id.trim().length > 0);
    if (validIds.length === 0) return;

    const nextDismissed = Array.from(new Set([...loadDismissedFeatureUpdateIds(), ...validIds]));
    saveDismissedFeatureUpdateIds(nextDismissed);

    const nextSnoozed = loadSnoozedFeatureUpdates();
    let snoozedChanged = false;
    for (const id of validIds) {
      if (id in nextSnoozed) {
        delete nextSnoozed[id];
        snoozedChanged = true;
      }
    }
    if (snoozedChanged) {
      saveSnoozedFeatureUpdates(nextSnoozed);
      setSnoozedMap(nextSnoozed);
    }

    setDismissedIds(nextDismissed);
    emitFeatureUpdatesSync();
  }, []);

  const markAsRead = useCallback(
    (id: string) => {
      markManyAsRead([id]);
    },
    [markManyAsRead]
  );

  const markAllAsRead = useCallback(() => {
    const allIds = historyUpdates.map((u) => u.id);
    const nextDismissed = Array.from(new Set([...loadDismissedFeatureUpdateIds(), ...allIds]));
    saveDismissedFeatureUpdateIds(nextDismissed);
    saveSnoozedFeatureUpdates({});
    setDismissedIds(nextDismissed);
    setSnoozedMap({});
    emitFeatureUpdatesSync();
  }, [historyUpdates]);

  const snoozeMany = useCallback((ids: string[], durationMs = FEATURE_UPDATE_SNOOZE_MS) => {
    const validIds = ids.filter((id) => typeof id === 'string' && id.trim().length > 0);
    if (validIds.length === 0) return;
    const until = Date.now() + durationMs;
    const nextSnoozed = { ...loadSnoozedFeatureUpdates() };
    for (const id of validIds) {
      nextSnoozed[id] = until;
    }
    saveSnoozedFeatureUpdates(nextSnoozed);
    setSnoozedMap(nextSnoozed);
    setNowTick(Date.now());
    emitFeatureUpdatesSync();
  }, []);

  const snoozeUpdate = useCallback(
    (id: string, durationMs = FEATURE_UPDATE_SNOOZE_MS) => {
      snoozeMany([id], durationMs);
    },
    [snoozeMany]
  );

  return {
    historyUpdates,
    activeUpdates,
    dismissedSet,
    unreadUpdates,
    unreadCount,
    nextToastUpdate,
    nextToastPayload,
    markAsRead,
    markManyAsRead,
    markAllAsRead,
    snoozeUpdate,
    snoozeMany,
    refreshLiveUpdates: () => fetchLiveUpdates(true),
  };
}
