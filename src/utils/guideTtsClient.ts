export type GuideVoiceLanguage = 'hi' | 'hinglish' | 'en';

export interface GuideAudioClipResult {
  kind: 'wav';
  blobUrl: string;
  revoke: () => void;
}

const GUIDE_AUDIO_CACHE_NAME = 'goalbeam-guide-tts-v2';
const MEMORY_BLOB_CACHE_MAX = 48;

const memoryBlobCache = new Map<string, Blob>();
const inFlightSyntheses = new Map<string, Promise<Blob>>();
let serverTtsCooldownUntil = 0;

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

/**
 * Returns (and creates if needed) the persistent AudioContext used by the tour so
 * gesture unlock persists across all steps and async TTS fetches.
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
 * Call synchronously inside user click gestures (language selection / replay / tap play)
 * to unlock WebAudio permanently for the guided tour without muting HTMLAudioElement.
 */
export function warmUpGuideAudioContext(): void {
  try {
    const ctx = getSharedGuideAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore WebAudio warm-up restrictions
  }
}

export function warmUpGuideAudioElement(_audioEl: HTMLAudioElement | null): void {
  warmUpGuideAudioContext();
}

export interface DecodedGuideAudio {
  buffer: AudioBuffer;
  durationMs: number;
}

export async function decodeGuideWavBlob(blob: Blob): Promise<DecodedGuideAudio | null> {
  const ctx = getSharedGuideAudioContext();
  if (!ctx) return null;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const arr = await blob.arrayBuffer();
    // Copy buffer because some browsers detach transferred ArrayBuffers during decodeAudioData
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
  };
}

/**
 * Strip emojis, markdown formatting, URLs, and rewrite symbols/acronyms so the AI voice
 * speaks every sentence smoothly without spelling abbreviations letter-by-letter.
 */
export function sanitizeGuideSpeechText(
  rawText: string,
  lang: GuideVoiceLanguage
): string {
  const andWord = lang === 'hi' ? 'और' : 'and';
  const percentWord = lang === 'hi' ? 'प्रतिशत' : 'percent';
  const markWord = lang === 'hi' ? 'मार्क' : 'mark';

  return String(rawText || '')
    // Remove emojis and symbol pictographs
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, ' ')
    // Replace URLs if any accidentally appear
    .replace(/https?:\/\/[^\s]+/gi, 'official portal link')
    // Strip markdown bold/italic/code tokens
    .replace(/[*_`~#]+/g, '')
    // Brand & CBSE curriculum pronunciations
    .replace(/\bGOALBEAM\b/gi, 'Goalbeam')
    .replace(/\bGoalbeam\b/g, 'Goalbeam')
    .replace(/\bDIKSHA\b/gi, 'Diksha')
    .replace(/\bePathshala\b/gi, 'e Pathshala')
    .replace(/\bDigraj\b/gi, 'Digraj')
    .replace(/\bDSR\b/g, 'Digraj Sir')
    .replace(/\bSST\b/g, 'Social Science')
    .replace(/\bNCERT\b/gi, 'N C E R T')
    .replace(/\bCBSE\b/gi, 'C B S E')
    .replace(/\bPYQs?\b/gi, (m) => (m.endsWith('s') ? 'previous year papers' : 'previous year paper'))
    .replace(/\bSQPs?\b/gi, (m) => (m.endsWith('s') ? 'sample papers' : 'sample paper'))
    .replace(/\bMCQs?\b/gi, (m) => (m.endsWith('s') ? 'multiple choice quizzes' : 'multiple choice quiz'))
    .replace(/\bPWA\b/g, 'offline app')
    .replace(/\bSRS Hub\b/gi, 'S R S Hub')
    .replace(/\bKPIs?\b/gi, 'key progress targets')
    .replace(/\bMindDesk\b/gi, 'Mind Desk')
    .replace(/\bCanvasCraft\b/gi, 'Canvas Craft')
    .replace(/\bPulseRadar\b/gi, 'Pulse Radar')
    .replace(/\bScholarCast\b/gi, 'Scholar Cast')
    .replace(/\bSonicFlow\b/gi, 'Sonic Flow')
    .replace(/\bAI\b/g, 'A I')
    .replace(/\b3D\b/g, 'three D')
    .replace(/\b16:9\b/g, 'widescreen')
    .replace(/\b5:00 AM\b/gi, 'five A M')
    .replace(/\b95\+/g, 'ninety five plus')
    .replace(/\b80-Mark\b/gi, `eighty ${markWord}`)
    .replace(/\b80\b/g, 'eighty')
    .replace(/\b54\b/g, 'fifty four')
    .replace(/\b25\b/g, 'twenty five')
    .replace(/\b10\b/g, 'ten')
    .replace(/(\d+)\s*%/g, `$1 ${percentWord}`)
    .replace(/\s*&\s*/g, ` ${andWord} `)
    .replace(/\s*[·•|—]+\s*/g, ', ')
    .replace(/\s*\/\s*/g, ' or ')
    .replace(/\s+/g, ' ')
    .trim();
}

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
    const response = new Response(blob, {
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

  const key = await hashCacheKey(lang, spokenText);

  const memBlob = memoryBlobCache.get(key);
  if (memBlob) {
    saveToMemoryCache(key, memBlob);
    return memBlob;
  }

  const persistentBlob = await readFromBrowserCacheStorage(key);
  if (persistentBlob) {
    saveToMemoryCache(key, persistentBlob);
    return persistentBlob;
  }

  if (Date.now() < serverTtsCooldownUntil) {
    throw new Error('Guide voice server cooldown active');
  }

  let pending = inFlightSyntheses.get(key);
  if (!pending) {
    pending = (async () => {
      const controller = new AbortController();
      const fetchTimeout = window.setTimeout(() => controller.abort(), 9500);
      try {
        const res = await fetch('/api/guide/tts', {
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
        if (contentType.includes('application/json')) {
          const info = await res.json().catch(() => ({}));
          const retrySecs = Number(info?.retryAfterSec || 600);
          const cooldownMs = Math.max(120_000, Math.min(3600_000, retrySecs * 1000));
          serverTtsCooldownUntil = Date.now() + cooldownMs;
          clearGuidePrefetchQueue();
          throw new Error(info?.reason || 'Guide voice fallback triggered');
        }

        if (!res.ok) {
          if (res.status === 429) {
            serverTtsCooldownUntil = Date.now() + 600_000;
            clearGuidePrefetchQueue();
          }
          throw new Error(`TTS HTTP ${res.status}`);
        }

        const blob = await res.blob();
        if (!blob || blob.size < 44) {
          throw new Error('Empty WAV blob received');
        }

        saveToMemoryCache(key, blob);
        void writeToBrowserCacheStorage(key, blob);
        return blob;
      } finally {
        window.clearTimeout(fetchTimeout);
      }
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

      try {
        await fetchGuideSpeechBlob(next.lang, next.stepId, next.text);
      } catch {
        // Ignore background prefetch errors silently
      }

      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  } finally {
    isPrefetchRunning = false;
  }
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

  void hashCacheKey(lang, spokenText).then((key) => {
    if (memoryBlobCache.has(key) || queuedKeys.has(key)) return;
    queuedKeys.add(key);
    prefetchQueue.push({ key, lang, stepId, text: rawText, priority });
    void pumpPrefetchQueue();
  });
}

export function clearGuidePrefetchQueue(): void {
  prefetchQueue.length = 0;
  queuedKeys.clear();
}

function pickMaleBrowserVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: 'hi' | 'en'
): SpeechSynthesisVoice | undefined {
  if (!voices || voices.length === 0) return undefined;
  const maleKeywords =
    /daniel|rishi|hemant|ravi|prabhat|madhur|david|mark|alex|george|aaron|arthur|male|guy|ryan|liam|christopher|google हिन्दी|google uk english male/i;
  const avoidFemale =
    /female|kore|swara|heera|kalpana|samantha|victoria|karen|zira|hazel|susan|aria|jenny|neerja/i;

  const langVoices = voices.filter((v) =>
    targetLang === 'hi'
      ? v.lang.toLowerCase().startsWith('hi')
      : v.lang.toLowerCase().startsWith('en')
  );
  const pool = langVoices.length > 0 ? langVoices : voices;
  return (
    pool.find((v) => maleKeywords.test(v.name)) ||
    pool.find((v) => !avoidFemale.test(v.name)) ||
    pool[0]
  );
}

/**
 * Resilient male-voice browser speechSynthesis fallback used ONLY when Gemini TTS server
 * is unavailable or temporarily throttled. Handles Chrome cancel/speak races, missing
 * Hindi voices, and ensures synchronized start/end callbacks without halting mid-tour.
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
    utterance.rate = lang === 'hi' ? 0.96 : 0.98;
    utterance.pitch = 0.88;
    utterance.volume = 1;

    try {
      const voices = window.speechSynthesis.getVoices();
      const picked = pickMaleBrowserVoice(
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
      // Do NOT stop mid-tour on browser synthesis error: advance smoothly along visual timeline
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

  // Delay ~130ms after cancel() so Chromium does not instantly drop the queued utterance
  speakDelayTimer = window.setTimeout(() => {
    if (cancelled || finished) return;
    speakAttempt(false);

    // If onstart hasn't fired within 900ms, still begin visual timeline cleanly
    startWatchdog = window.setTimeout(() => {
      triggerStartOnce();
    }, 900);

    // Keep-alive prevents Chromium from stalling long utterances mid-sentence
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
  }, 130);

  return () => {
    cancelled = true;
    finished = true;
    clearTimers();
    try {
      window.speechSynthesis.cancel();
    } catch {}
  };
}
