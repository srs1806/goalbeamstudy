import { GuideVoiceLanguage, sanitizeGuideSpeechText } from './guideSpeechSanitizer';
export type { GuideVoiceLanguage };
export { sanitizeGuideSpeechText };

export interface GuideAudioClipResult {
  kind: 'wav';
  blobUrl: string;
  revoke: () => void;
}

export interface SyncCachedGuideAudio {
  blob: Blob;
  durationMs: number | null;
}

const GUIDE_AUDIO_CACHE_NAME = 'goalbeam-guide-tts-v8';
const MEMORY_BLOB_CACHE_MAX = 64;
const SILENT_WARMUP_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
const REMOTE_TTS_ORIGIN = (
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GUIDE_TTS_ORIGIN) ||
  'https://ais-pre-6w7glvhulcqoh47lsmotwo-231466351973.asia-east1.run.app'
).replace(/\/+$/, '');

const memoryBlobCache = new Map<string, Blob>();
const syncMemoryBlobCache = new Map<string, SyncCachedGuideAudio>();
const inFlightSyntheses = new Map<string, Promise<Blob>>();
let serverTtsCooldownUntil = 0;
let localTtsRouteMissing = false;

let sharedAudioCtx: AudioContext | null = null;

interface PrefetchQueueItem {
  key: string;
  lang: GuideVoiceLanguage;
  stepId: string;
  text: string;
  priority: number;
}

const prefetchQueue: PrefetchQueueItem[] = [];
const queuedKeys = new Set<string>();
let isPrefetchRunning = false;
let lastFetchWasCacheHit = true;

/**
 * Returns (and creates if needed) the persistent AudioContext used as a backup decoder.
 */
export function getSharedGuideAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

/**
 * Call synchronously inside user click gestures to unlock WebAudio if needed.
 */
export function warmUpGuideAudioContext(): void {
  try {
    const ctx = getSharedGuideAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 24000);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore WebAudio warm-up restrictions
  }
}

/**
 * Warms up both HTMLAudioElement (primary crisp player) and WebAudio + browser voice list
 * synchronously inside a direct user click gesture so autoplay stays unlocked across steps.
 */
export function warmUpGuideAudioElement(audioEl: HTMLAudioElement | null): void {
  warmUpGuideAudioContext();
  if (typeof Audio !== 'undefined') {
    try {
      const unlockEl = new Audio(SILENT_WARMUP_WAV);
      unlockEl.muted = false;
      unlockEl.volume = 0.01;
      const p = unlockEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          try {
            unlockEl.pause();
            unlockEl.src = '';
          } catch {}
        }).catch(() => {});
      }
    } catch {
      // ignore gesture unlock restriction
    }
  }
  if (audioEl) {
    try {
      audioEl.muted = false;
      audioEl.volume = 1.0;
    } catch {}
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  } catch {}
}

export interface DecodedGuideAudio {
  buffer: AudioBuffer;
  durationMs: number;
}

export async function readWavBlobDurationMs(blob: Blob): Promise<number | null> {
  try {
    if (!blob || blob.size <= 44) return null;
    const headerSlice = blob.slice(0, Math.min(256, blob.size));
    const buf = await headerSlice.arrayBuffer();
    if (buf.byteLength < 44) return null;
    const view = new DataView(buf);
    const riff =
      String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    if (riff !== 'RIFF') return null;

    const byteRate = view.getUint32(28, true);
    if (!Number.isFinite(byteRate) || byteRate <= 0) return null;

    // Locate 'data' chunk within header slice
    for (let offset = 12; offset + 8 <= buf.byteLength; ) {
      const chunkId = String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );
      const chunkSize = view.getUint32(offset + 4, true);
      if (chunkId === 'data') {
        const effectiveBytes = Math.min(chunkSize, Math.max(0, blob.size - (offset + 8)));
        const ms = Math.round((effectiveBytes / byteRate) * 1000);
        return ms > 200 ? ms : null;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    const fallbackMs = Math.round(((blob.size - 44) / byteRate) * 1000);
    return fallbackMs > 200 ? fallbackMs : null;
  } catch {
    return null;
  }
}

export async function decodeGuideWavBlob(blob: Blob): Promise<DecodedGuideAudio | null> {
  const ctx = getSharedGuideAudioContext();
  if (!ctx) return null;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const arr = await blob.arrayBuffer();
    const copy = arr.slice(0);
    const decoded = await ctx.decodeAudioData(copy);
    if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
      return null;
    }
    return {
      buffer: decoded,
      durationMs: Math.round(decoded.duration * 1000),
    };
  } catch {
    return null;
  }
}

export interface WebAudioPlaybackHandle {
  pause: () => void;
  resume: () => boolean;
  stop: () => void;
  isRunning: () => boolean;
  getElapsedMs: () => number;
}

export function playDecodedGuideAudio(
  buffer: AudioBuffer,
  options: {
    onStart?: (durationMs: number) => void;
    onEnd?: () => void;
    onBlocked?: () => void;
  }
): WebAudioPlaybackHandle | null {
  const ctx = getSharedGuideAudioContext();
  if (!ctx) return null;

  const durationMs = Math.round(buffer.duration * 1000);
  let stopped = false;
  let finished = false;
  let paused = false;
  let offsetSec = 0;
  let startedAtCtxTime = 0;
  let activeSource: AudioBufferSourceNode | null = null;
  let safetyTimer: number | null = null;

  const clearSafety = () => {
    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  };

  const cleanupSource = () => {
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop();
        activeSource.disconnect();
      } catch {
        // ignore if already stopped
      }
      activeSource = null;
    }
  };

  const finishOnce = () => {
    if (stopped || finished) return;
    finished = true;
    clearSafety();
    cleanupSource();
    options.onEnd?.();
  };

  const launchFromOffset = (startOffsetSec: number, isInitialStart: boolean) => {
    if (stopped || finished) return;
    cleanupSource();
    const remainingSec = Math.max(0.05, buffer.duration - startOffsetSec);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    activeSource = source;

    source.onended = () => {
      if (stopped || finished || paused) return;
      finishOnce();
    };

    clearSafety();
    safetyTimer = window.setTimeout(() => {
      if (!stopped && !finished && !paused) {
        finishOnce();
      }
    }, Math.round(remainingSec * 1000) + 1800);

    startedAtCtxTime = ctx.currentTime;
    try {
      source.start(0, startOffsetSec);
      if (isInitialStart) {
        options.onStart?.(durationMs);
      }
    } catch {
      cleanupSource();
      clearSafety();
      if (!stopped && !finished) {
        options.onBlocked?.();
      }
    }
  };

  const startPlayback = async () => {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    if (stopped || finished) return;
    if (ctx.state !== 'running') {
      options.onBlocked?.();
      return;
    }
    launchFromOffset(0, true);
  };

  void startPlayback();

  return {
    pause: () => {
      if (stopped || finished || paused) return;
      paused = true;
      clearSafety();
      const elapsedSec = Math.max(0, ctx.currentTime - startedAtCtxTime);
      offsetSec = Math.min(buffer.duration - 0.05, offsetSec + elapsedSec);
      cleanupSource();
    },
    resume: () => {
      if (stopped || finished || !paused) return false;
      paused = false;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      launchFromOffset(offsetSec, false);
      return true;
    },
    stop: () => {
      stopped = true;
      paused = false;
      clearSafety();
      cleanupSource();
    },
    isRunning: () => !stopped && !finished && !paused,
    getElapsedMs: () => {
      if (stopped) return 0;
      if (finished) return durationMs;
      if (paused) return Math.round(offsetSec * 1000);
      const liveElapsed = Math.max(0, ctx.currentTime - startedAtCtxTime);
      return Math.min(durationMs, Math.round((offsetSec + liveElapsed) * 1000));
    },
  };
}

// sanitizeGuideSpeechText is imported & re-exported from ./guideSpeechSanitizer

async function hashCacheKey(lang: GuideVoiceLanguage, text: string): Promise<string> {
  const payload = `${lang}::${text}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `${lang}-${hex.slice(0, 32)}`;
    }
  } catch {
    // Fallback hash below
  }
  let h1 = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h1 ^= payload.charCodeAt(i);
    h1 = Math.imul(h1, 16777619);
  }
  return `${lang}-fnv-${(h1 >>> 0).toString(16)}-${payload.length}`;
}

function saveToSyncCache(
  lang: GuideVoiceLanguage,
  spokenText: string,
  blob: Blob,
  durationMs: number | null = null
): void {
  const syncKey = `${lang}::${spokenText}`;
  const existing = syncMemoryBlobCache.get(syncKey);
  if (existing) {
    syncMemoryBlobCache.delete(syncKey);
  } else if (syncMemoryBlobCache.size >= MEMORY_BLOB_CACHE_MAX) {
    const oldest = syncMemoryBlobCache.keys().next().value;
    if (oldest) syncMemoryBlobCache.delete(oldest);
  }
  const entry: SyncCachedGuideAudio = {
    blob,
    durationMs: durationMs ?? existing?.durationMs ?? null,
  };
  syncMemoryBlobCache.set(syncKey, entry);
  if (entry.durationMs === null) {
    void readWavBlobDurationMs(blob).then((ms) => {
      if (ms !== null && syncMemoryBlobCache.get(syncKey)?.blob === blob) {
        syncMemoryBlobCache.set(syncKey, { blob, durationMs: ms });
      }
    });
  }
}

export function getSyncCachedGuideSpeech(
  lang: GuideVoiceLanguage,
  rawText: string
): SyncCachedGuideAudio | null {
  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  if (!spokenText) return null;
  const syncKey = `${lang}::${spokenText}`;
  const hit = syncMemoryBlobCache.get(syncKey);
  if (!hit) return null;
  syncMemoryBlobCache.delete(syncKey);
  syncMemoryBlobCache.set(syncKey, hit);
  return hit;
}

function saveToMemoryCache(key: string, blob: Blob): void {
  if (memoryBlobCache.has(key)) {
    memoryBlobCache.delete(key);
  } else if (memoryBlobCache.size >= MEMORY_BLOB_CACHE_MAX) {
    const oldest = memoryBlobCache.keys().next().value;
    if (oldest) memoryBlobCache.delete(oldest);
  }
  memoryBlobCache.set(key, blob);
}

async function readFromBrowserCacheStorage(key: string): Promise<Blob | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(GUIDE_AUDIO_CACHE_NAME);
    const cacheUrl = `/__goalbeam-guide-tts/${encodeURIComponent(key)}`;
    const match = await cache.match(cacheUrl);
    if (!match || !match.ok) return null;
    const blob = await match.blob();
    return blob && blob.size > 44 ? blob : null;
  } catch {
    return null;
  }
}

async function writeToBrowserCacheStorage(key: string, blob: Blob): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(GUIDE_AUDIO_CACHE_NAME);
    const cacheUrl = `/__goalbeam-guide-tts/${encodeURIComponent(key)}`;
    const response = new Response(blob.slice(0), {
      status: 200,
      headers: {
        'Content-Type': blob.type || 'audio/wav',
        'X-Goalbeam-Cached': '1',
      },
    });
    await cache.put(cacheUrl, response);
  } catch {
    // Non-fatal if browser blocks CacheStorage in private mode
  }
}

async function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function requestGuideTtsFromEndpoint(
  endpointUrl: string,
  lang: GuideVoiceLanguage,
  stepId: string,
  spokenText: string,
  outerSignal?: AbortSignal
): Promise<{ blob?: Blob; missingRoute?: boolean; cacheHit?: boolean }> {
  const controller = new AbortController();
  let timedOut = false;
  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    outerSignal.addEventListener('abort', onOuterAbort, { once: true });
  }
  const fetchTimeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 45000);

  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang,
        stepId,
        text: spokenText,
      }),
      signal: controller.signal,
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    // Static host (e.g. GitHub Pages) returns 404/405 or HTML page instead of TTS API
    if (res.status === 404 || res.status === 405 || contentType.includes('text/html')) {
      return { missingRoute: true };
    }

    if (contentType.includes('application/json')) {
      const info = await res.json().catch(() => ({}));
      const retrySecs = Number(info?.retryAfterSec || 6);
      const isDaily = Boolean(info?.isDailyQuota) || retrySecs >= 600;
      const cooldownMs = isDaily
        ? Math.min(30_000, Math.max(10_000, retrySecs * 1000))
        : Math.min(6_000, Math.max(1_500, retrySecs * 1000));
      serverTtsCooldownUntil = Date.now() + cooldownMs;
      clearGuidePrefetchQueue();
      const err: Error & { retryAfterMs?: number; isDailyQuota?: boolean; status?: number } =
        new Error(info?.error || info?.reason || 'Guide voice temporary limit');
      err.retryAfterMs = cooldownMs;
      err.isDailyQuota = isDaily;
      err.status = res.status;
      throw err;
    }

    if (!res.ok) {
      if (res.status === 429) {
        serverTtsCooldownUntil = Date.now() + 6_000;
        clearGuidePrefetchQueue();
      }
      const err: Error & { status?: number; retryAfterMs?: number } = new Error(
        `TTS HTTP ${res.status}`
      );
      err.status = res.status;
      if (res.status === 429) err.retryAfterMs = 6_000;
      throw err;
    }

    const blob = await res.blob();
    if (!blob || blob.size <= 44) {
      throw new Error('Empty WAV blob received');
    }
    const cacheHeader = (res.headers.get('x-guide-tts-cache') || '').toLowerCase();
    const cacheHit = cacheHeader.startsWith('hit');
    return { blob, cacheHit };
  } catch (err: any) {
    if (outerSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (timedOut || err?.name === 'AbortError') {
      throw new Error('Guide voice request timed out');
    }
    throw err;
  } finally {
    window.clearTimeout(fetchTimeout);
    outerSignal?.removeEventListener('abort', onOuterAbort);
  }
}

export async function fetchGuideSpeechBlob(
  lang: GuideVoiceLanguage,
  stepId: string,
  rawText: string,
  signal?: AbortSignal
): Promise<Blob> {
  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  if (!spokenText) {
    throw new Error('Empty narration text');
  }

  const syncHit = syncMemoryBlobCache.get(`${lang}::${spokenText}`);
  if (syncHit) {
    lastFetchWasCacheHit = true;
    return syncHit.blob;
  }

  const key = await hashCacheKey(lang, spokenText);

  const memBlob = memoryBlobCache.get(key);
  if (memBlob) {
    lastFetchWasCacheHit = true;
    saveToMemoryCache(key, memBlob);
    saveToSyncCache(lang, spokenText, memBlob);
    return memBlob;
  }

  const persistentBlob = await readFromBrowserCacheStorage(key);
  if (persistentBlob) {
    lastFetchWasCacheHit = true;
    saveToMemoryCache(key, persistentBlob);
    saveToSyncCache(lang, spokenText, persistentBlob);
    return persistentBlob;
  }

  const remainingCooldownMs = serverTtsCooldownUntil - Date.now();
  if (remainingCooldownMs > 0) {
    if (remainingCooldownMs <= 18_000) {
      await waitAbortable(remainingCooldownMs + 250, signal);
    } else {
      throw new Error('Guide voice server quota cooldown active');
    }
  }

  let pending = inFlightSyntheses.get(key);
  if (!pending) {
    pending = (async () => {
      const candidateUrls: string[] = [];
      if (!localTtsRouteMissing) {
        candidateUrls.push('/api/guide-tts');
      } else {
        const currentOrigin =
          typeof window !== 'undefined' && window.location ? window.location.origin : '';
        if (REMOTE_TTS_ORIGIN && REMOTE_TTS_ORIGIN !== currentOrigin) {
          candidateUrls.push(`${REMOTE_TTS_ORIGIN}/api/guide-tts`);
        }
      }

      const remainingCooldownMs = serverTtsCooldownUntil - Date.now();
      if (remainingCooldownMs > 0) {
        if (remainingCooldownMs <= 12_000) {
          await waitAbortable(remainingCooldownMs + 250, signal);
        } else {
          throw new Error('Guide voice server quota cooldown active');
        }
      }

      let lastErr: unknown;
      for (const endpoint of candidateUrls) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const result = await requestGuideTtsFromEndpoint(
              endpoint,
              lang,
              stepId,
              spokenText
            );
            if (result.missingRoute) {
              if (endpoint === '/api/guide-tts') {
                localTtsRouteMissing = true;
                const currentOrigin =
                  typeof window !== 'undefined' && window.location ? window.location.origin : '';
                if (REMOTE_TTS_ORIGIN && REMOTE_TTS_ORIGIN !== currentOrigin) {
                  candidateUrls.push(`${REMOTE_TTS_ORIGIN}/api/guide-tts`);
                }
              }
              break;
            }
            if (result.blob) {
              lastFetchWasCacheHit = Boolean(result.cacheHit);
              saveToMemoryCache(key, result.blob);
              saveToSyncCache(lang, spokenText, result.blob);
              void writeToBrowserCacheStorage(key, result.blob);
              return result.blob;
            }
          } catch (err: any) {
            lastErr = err;
            if (err?.isDailyQuota) {
              throw err;
            }
            if (err?.retryAfterMs && attempt === 0 && Number(err.retryAfterMs) <= 12_000) {
              await waitAbortable(Number(err.retryAfterMs) + 250);
              continue;
            }
            if (Date.now() < serverTtsCooldownUntil) {
              throw err;
            }
            const status = Number(err?.status || 0);
            if (status >= 400 && status < 500 && status !== 429) {
              break;
            }
            if (attempt === 0) {
              await waitAbortable(700);
            }
          }
        }
      }

      throw lastErr instanceof Error ? lastErr : new Error('Unable to fetch guide voice audio');
    })().finally(() => {
      inFlightSyntheses.delete(key);
    });
    inFlightSyntheses.set(key, pending);
  }

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (!signal) {
    return pending;
  }

  return new Promise<Blob>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    pending!.then(
      (b) => {
        signal.removeEventListener('abort', onAbort);
        resolve(b);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

async function pumpPrefetchQueue(): Promise<void> {
  if (isPrefetchRunning) return;
  isPrefetchRunning = true;

  try {
    while (prefetchQueue.length > 0) {
      if (Date.now() < serverTtsCooldownUntil) {
        prefetchQueue.length = 0;
        queuedKeys.clear();
        break;
      }
      prefetchQueue.sort((a, b) => a.priority - b.priority);
      const next = prefetchQueue.shift();
      if (!next) break;
      queuedKeys.delete(next.key);

      lastFetchWasCacheHit = false;
      try {
        await fetchGuideSpeechBlob(next.lang, next.stepId, next.text);
      } catch {
        // Ignore background prefetch errors silently
      }

      // Cache hits advance almost instantly; fresh upstream synthesis waits ~650ms
      const paceMs = lastFetchWasCacheHit ? 45 : 650;
      await new Promise((resolve) => setTimeout(resolve, paceMs));
    }
  } finally {
    isPrefetchRunning = false;
  }
}

export async function hasCachedGuideSpeechBlob(
  lang: GuideVoiceLanguage,
  rawText: string
): Promise<boolean> {
  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  if (!spokenText) return false;
  const key = await hashCacheKey(lang, spokenText);
  if (memoryBlobCache.has(key)) return true;
  const stored = await readFromBrowserCacheStorage(key);
  if (stored) {
    saveToMemoryCache(key, stored);
    return true;
  }
  return false;
}

export function enqueueGuideAudioPrefetch(
  lang: GuideVoiceLanguage,
  stepId: string,
  rawText: string,
  priority = 1
): void {
  if (Date.now() < serverTtsCooldownUntil) return;
  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  if (!spokenText) return;

  if (syncMemoryBlobCache.has(`${lang}::${spokenText}`)) return;

  void hashCacheKey(lang, spokenText).then(async (key) => {
    const existingMem = memoryBlobCache.get(key);
    if (existingMem) {
      saveToSyncCache(lang, spokenText, existingMem);
      return;
    }
    if (queuedKeys.has(key)) {
      // Promote priority if already queued
      const existing = prefetchQueue.find((item) => item.key === key);
      if (existing && priority < existing.priority) {
        existing.priority = priority;
      }
      return;
    }
    const cached = await readFromBrowserCacheStorage(key);
    if (cached) {
      saveToMemoryCache(key, cached);
      saveToSyncCache(lang, spokenText, cached);
      return;
    }
    queuedKeys.add(key);
    prefetchQueue.push({ key, lang, stepId, text: rawText, priority });
    void pumpPrefetchQueue();
  });
}

export function clearGuidePrefetchQueue(): void {
  prefetchQueue.length = 0;
  queuedKeys.clear();
}

function pickNaturalBrowserVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: 'hi' | 'en'
): SpeechSynthesisVoice | undefined {
  if (!voices || voices.length === 0) return undefined;

  const langVoices = voices.filter((v) =>
    targetLang === 'hi'
      ? v.lang.toLowerCase().startsWith('hi')
      : v.lang.toLowerCase().startsWith('en')
  );
  const pool = langVoices.length > 0 ? langVoices : voices;

  // Prefer natural / neural cloud voices first so fallback sounds clean, never robotic
  const neuralNatural = /natural|online|google|neural|rishi|madhur|prabhat|sangeeta|daniel|arthur|ryan|andrew|guy|lekha/i;
  const avoidRobotic = /espeak|compact|robot/i;

  return (
    pool.find((v) => neuralNatural.test(v.name) && !avoidRobotic.test(v.name)) ||
    pool.find((v) => !avoidRobotic.test(v.name)) ||
    pool[0]
  );
}

/**
 * Clean natural-pitch browser speechSynthesis fallback used ONLY when Gemini AI voice
 * server is unreachable or quota-cooled.
 */
export function speakFallbackMaleBrowserVoice(
  rawText: string,
  lang: GuideVoiceLanguage,
  options: {
    onStart?: (estimatedDurationMs: number) => void;
    onEnd?: () => void;
    onUnavailable?: (estimatedDurationMs: number) => void;
  }
): () => void {
  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  const estimatedDurationMs = Math.max(4600, Math.min(20000, spokenText.length * 64));

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onUnavailable?.(estimatedDurationMs);
    const t = globalThis.setTimeout(() => options.onEnd?.(), estimatedDurationMs);
    return () => globalThis.clearTimeout(t);
  }

  let cancelled = false;
  let started = false;
  let finished = false;
  let retriedDefaultVoice = false;

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {}

  let startWatchdog: number | null = null;
  let safetyTimer: number | null = null;
  let speakDelayTimer: number | null = null;
  let keepAliveTimer: number | null = null;

  const clearTimers = () => {
    if (startWatchdog !== null) {
      window.clearTimeout(startWatchdog);
      startWatchdog = null;
    }
    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (speakDelayTimer !== null) {
      window.clearTimeout(speakDelayTimer);
      speakDelayTimer = null;
    }
    if (keepAliveTimer !== null) {
      window.clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
  };

  const triggerStartOnce = () => {
    if (cancelled || finished || started) return;
    started = true;
    options.onStart?.(estimatedDurationMs);
  };

  const triggerEndOnce = () => {
    if (cancelled || finished) return;
    finished = true;
    clearTimers();
    if (!started) {
      triggerStartOnce();
    }
    options.onEnd?.();
  };

  const speakAttempt = (useDefaultFallbackLang: boolean) => {
    if (cancelled || finished) return;
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = useDefaultFallbackLang ? 'en-US' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = lang === 'hi' ? 0.90 : 0.92;
    utterance.pitch = 1.0;
    utterance.volume = 1;

    try {
      const voices = window.speechSynthesis.getVoices();
      const picked = pickNaturalBrowserVoice(
        voices,
        useDefaultFallbackLang || lang !== 'hi' ? 'en' : 'hi'
      );
      if (picked) {
        utterance.voice = picked;
      }
    } catch {
      // ignore voice lookup issues
    }

    utterance.onstart = () => {
      if (cancelled || finished) return;
      if (startWatchdog !== null) {
        window.clearTimeout(startWatchdog);
        startWatchdog = null;
      }
      triggerStartOnce();
    };

    utterance.onend = () => {
      triggerEndOnce();
    };

    utterance.onerror = () => {
      if (cancelled || finished) return;
      if (!started && !retriedDefaultVoice) {
        retriedDefaultVoice = true;
        try {
          window.speechSynthesis.cancel();
        } catch {}
        speakDelayTimer = window.setTimeout(() => {
          speakAttempt(true);
        }, 120);
        return;
      }
      if (!started) {
        options.onUnavailable?.(estimatedDurationMs);
      }
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      safetyTimer = window.setTimeout(() => {
        triggerEndOnce();
      }, started ? 1200 : estimatedDurationMs);
    };

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      if (!cancelled && !finished) {
        if (!started) options.onUnavailable?.(estimatedDurationMs);
        safetyTimer = window.setTimeout(() => triggerEndOnce(), estimatedDurationMs);
      }
    }
  };

  const startWhenVoicesReady = () => {
    if (cancelled || finished) return;
    const launch = () => {
      if (cancelled || finished) return;
      speakAttempt(false);

      startWatchdog = window.setTimeout(() => {
        if (!started && !cancelled && !finished) {
          options.onUnavailable?.(estimatedDurationMs);
        }
      }, 1100);

      keepAliveTimer = window.setInterval(() => {
        if (cancelled || finished) return;
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {}
      }, 3500);

      safetyTimer = window.setTimeout(() => {
        triggerEndOnce();
      }, estimatedDurationMs + 2800);
    };

    try {
      const existing = window.speechSynthesis.getVoices();
      if (existing && existing.length > 0) {
        launch();
        return;
      }
      let launched = false;
      const once = () => {
        if (launched) return;
        launched = true;
        try {
          window.speechSynthesis.removeEventListener('voiceschanged', once);
        } catch {}
        launch();
      };
      window.speechSynthesis.addEventListener('voiceschanged', once);
      speakDelayTimer = window.setTimeout(once, 420);
    } catch {
      launch();
    }
  };

  speakDelayTimer = window.setTimeout(startWhenVoicesReady, 130);

  return () => {
    cancelled = true;
    finished = true;
    clearTimers();
    try {
      window.speechSynthesis.cancel();
    } catch {}
  };
}
