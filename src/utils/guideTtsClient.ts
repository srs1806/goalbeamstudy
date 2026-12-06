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
    .replace(/\bNCERT\b/g, 'N C E R T')
    .replace(/\bCBSE\b/g, 'C B S E')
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
    .replace(/\b3D\b/gi, 'three D')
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
      const res = await fetch('/api/guide/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          stepId,
          text: spokenText,
        }),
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

      // Gentle spacing between background prefetches to respect quota
      await new Promise((resolve) => setTimeout(resolve, 260));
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

/**
 * Call synchronously inside user language-selection click gesture so browser audio
 * context / HTMLAudioElement playback permissions are unlocked for the guided tour.
 */
export function warmUpGuideAudioElement(audioEl: HTMLAudioElement | null): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.00001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(0);
      osc.stop(ctx.currentTime + 0.02);
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 150);
    }
  } catch {
    // ignore WebAudio warm-up issues
  }

  if (audioEl) {
    try {
      // Minimal valid silent 8kHz mono WAV data URI
      const silentWarmUri =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audioEl.muted = true;
      audioEl.src = silentWarmUri;
      const p = audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          // Only pause/clear if Step 0 hasn't already loaded real blob narration onto this element
          if (audioEl.src === silentWarmUri) {
            audioEl.pause();
            audioEl.removeAttribute('src');
          }
          audioEl.muted = false;
        }).catch(() => {
          audioEl.muted = false;
        });
      } else {
        audioEl.muted = false;
      }
    } catch {
      audioEl.muted = false;
    }
  }
}

/**
 * Male-voice browser speechSynthesis fallback used ONLY when Gemini TTS server
 * is unavailable or temporarily throttled. Strictly picks male-timbre voices.
 */
export function speakFallbackMaleBrowserVoice(
  rawText: string,
  lang: GuideVoiceLanguage,
  options: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.();
    return () => {};
  }

  let cancelled = false;
  try {
    window.speechSynthesis.cancel();
  } catch {}

  const spokenText = sanitizeGuideSpeechText(rawText, lang);
  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.rate = lang === 'hi' ? 0.96 : 0.98;
  utterance.pitch = 0.88; // Warm, lower male host register
  utterance.volume = 1;

  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const maleKeywords =
        /daniel|rishi|hemant|ravi|prabhat|madhur|david|mark|alex|george|aaron|arthur|male|guy|ryan|liam|christopher/i;
      const avoidFemale =
        /female|kore|swara|heera|kalpana|samantha|victoria|karen|zira|hazel|susan|aria|jenny|neerja/i;

      const langVoices = voices.filter((v) =>
        lang === 'hi'
          ? v.lang.toLowerCase().startsWith('hi')
          : v.lang.toLowerCase().startsWith('en')
      );
      const pool = langVoices.length > 0 ? langVoices : voices;
      const picked =
        pool.find((v) => maleKeywords.test(v.name)) ||
        pool.find((v) => !avoidFemale.test(v.name)) ||
        pool[0];
      if (picked) {
        utterance.voice = picked;
      }
    }
  } catch {
    // ignore voice selection fallback
  }

  let started = false;
  let finished = false;
  const approxDurationMs = Math.max(4500, Math.min(22000, spokenText.length * 68));

  const triggerStartOnce = () => {
    if (cancelled || finished || started) return;
    started = true;
    options.onStart?.();
  };

  const triggerEndOnce = () => {
    if (cancelled || finished) return;
    finished = true;
    window.clearTimeout(safetyTimer);
    window.clearTimeout(startWatchdog);
    window.clearTimeout(speakDelayTimer);
    if (!started) {
      triggerStartOnce();
    }
    options.onEnd?.();
  };

  const startWatchdog = window.setTimeout(() => {
    triggerStartOnce();
  }, 1100);

  const safetyTimer = window.setTimeout(() => {
    triggerEndOnce();
  }, approxDurationMs + 2500);

  utterance.onstart = () => {
    window.clearTimeout(startWatchdog);
    triggerStartOnce();
  };

  utterance.onend = () => {
    triggerEndOnce();
  };

  utterance.onerror = () => {
    if (cancelled || finished) return;
    finished = true;
    window.clearTimeout(safetyTimer);
    window.clearTimeout(startWatchdog);
    window.clearTimeout(speakDelayTimer);
    if (!started) options.onError?.();
    else options.onEnd?.();
  };

  // Defer speak slightly after cancel() so Chrome doesn't abort the newly queued utterance
  const speakDelayTimer = window.setTimeout(() => {
    if (cancelled || finished) return;
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      if (!cancelled && !finished) {
        finished = true;
        window.clearTimeout(safetyTimer);
        window.clearTimeout(startWatchdog);
        options.onError?.();
      }
    }
  }, 40);

  return () => {
    cancelled = true;
    finished = true;
    window.clearTimeout(safetyTimer);
    window.clearTimeout(startWatchdog);
    window.clearTimeout(speakDelayTimer);
    try {
      window.speechSynthesis.cancel();
    } catch {}
  };
}
