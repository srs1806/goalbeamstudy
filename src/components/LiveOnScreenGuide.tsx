import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Headphones,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ActiveScreen } from '../types/tracker';

export interface GuideMCQOption {
  id: string;
  label: string;
  isCorrect: boolean;
  wrongSpokenCompliment?: string;
}

export type PenMarkKind = 'underline' | 'bracket' | 'ring';

export interface LiveGuideStep {
  id: string;
  screen: ActiveScreen;
  targetSelector: string;
  expandExtras?: boolean;
  penKind: PenMarkKind;
  /** 'ask-first': pause & quiz first, then explain. 'explain-first': explain simply on screen, then pause & quiz */
  flowMode: 'ask-first' | 'explain-first';
  question: string;
  spokenQuestion: string;
  spokenPreExplanation?: string;
  spokenAfterCorrect: string;
  options: [GuideMCQOption, GuideMCQOption, GuideMCQOption];
}

// Convert acronyms, brand caps & digits into plain whole words so browser TTS never spells letter-by-letter.
function sanitizeSpeechText(raw: string): string {
  return raw
    .replace(/\bGOALBEAM\b/gi, 'Goalbeam')
    .replace(/\bDIKSHA\b/gi, 'Diksha')
    .replace(/\bePathshala\b/gi, 'e Pathshala')
    .replace(/\bTrendzOfShahid\b/gi, 'Trendz of Shahid')
    .replace(/\bNCERT\b/g, 'official textbook')
    .replace(/\bCBSE\b/g, 'board exam')
    .replace(/10-MCQ/gi, 'ten question quiz')
    .replace(/\bMCQ\b/g, 'quiz')
    .replace(/\bMCQs\b/g, 'quizzes')
    .replace(/\bPWA\b/g, 'offline app')
    .replace(/\bSRS\b/g, 'Shahid hub')
    .replace(/\bPDF\b/g, 'study file')
    .replace(/\bPDFs\b/g, 'study files')
    .replace(/\bSQP\b/g, 'sample paper')
    .replace(/\bSQPs\b/g, 'sample papers')
    .replace(/\bPYQ\b/g, 'past paper')
    .replace(/\bPYQs\b/g, 'past papers')
    .replace(/\bAI\b/g, 'smart assistant')
    .replace(/\b5:00 AM\b/gi, 'five in the morning')
    .replace(/\b5 AM\b/gi, 'five in the morning')
    .replace(/\b100%\b/g, 'one hundred percent')
    .replace(/\b16:9\b/g, 'widescreen')
    .replace(/\b54\b/g, 'fifty four')
    .replace(/\b10\b/g, 'ten')
    .replace(/\b1st\b/gi, 'first')
    .replace(/\s+/g, ' ')
    .trim();
}

function playFeedbackTone(kind: 'correct' | 'wrong') {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(190, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 350);
  } catch {
    // ignore audio errors
  }
}

function buildPenPaths(r: { top: number; left: number; width: number; height: number }, kind: PenMarkKind): string[] {
  const x = r.left;
  const y = r.top;
  const w = r.width;
  const h = r.height;

  if (kind === 'underline') {
    const uy = y + h + 5;
    return [
      `M ${x + 8} ${uy} Q ${x + w * 0.5} ${uy - 4} ${x + w - 8} ${uy + 1}`,
      `M ${x + 22} ${uy + 5} Q ${x + w * 0.55} ${uy + 2} ${x + w - 24} ${uy + 6}`,
    ];
  }

  if (kind === 'bracket') {
    const lx = x - 6;
    const rx = x + w + 6;
    return [
      `M ${lx + 10} ${y + 2} L ${lx} ${y + 2} L ${lx} ${y + h - 2} L ${lx + 10} ${y + h - 2}`,
      `M ${rx - 10} ${y + 2} L ${rx} ${y + 2} L ${rx} ${y + h - 2} L ${rx - 10} ${y + h - 2}`,
    ];
  }

  // 'ring': hand-drawn rounded pen loop hugging the target card
  const cx = x + w / 2;
  const padX = 5;
  const padY = 5;
  return [
    `M ${cx} ${y - padY} C ${x + w + padX} ${y - padY}, ${x + w + padX} ${y + h + padY}, ${cx} ${y + h + padY} C ${x - padX} ${y + h + padY}, ${x - padX} ${y - padY}, ${cx + 12} ${y - padY + 2}`,
  ];
}

export const LIVE_GUIDE_STEPS: LiveGuideStep[] = [
  {
    id: 'header-srs-themes',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="header-controls"]',
    penKind: 'underline',
    flowMode: 'explain-first',
    spokenPreExplanation:
      'Hello, and welcome to Goalbeam. I made this website to help Class ten students study better. First, look at the top corner here. From these buttons, you can pick five calm screen colors for day or night reading. You can save Goalbeam on your phone to use offline. And you can open Shahid hub with one click.',
    question: 'If your internet stops in the morning, how can you still use Goalbeam?',
    spokenQuestion:
      'Quick question for you. If your internet stops in the morning, how can you still use Goalbeam?',
    spokenAfterCorrect:
      'Yes, right! Just tap Install once, and you can study quietly offline anytime. Now, let us look at your main Home box.',
    options: [
      { id: 'a', label: 'Save it from the top bar & study offline anytime', isCorrect: true },
      {
        id: 'b',
        label: 'Pay money every month to unlock it',
        isCorrect: false,
        wrongSpokenCompliment:
          'Nice try, but that is wrong. Goalbeam is totally free. Just tap Install up top once, and it works offline anytime.',
      },
      {
        id: 'c',
        label: 'Take photos of every single page',
        isCorrect: false,
        wrongSpokenCompliment:
          'Good guess, though that is wrong. You do not need photos. Tapping Install keeps the whole app ready offline.',
      },
    ],
  },
  {
    id: 'hero-streak-resources',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="hero-welcome"]',
    penKind: 'bracket',
    flowMode: 'ask-first',
    question: 'What simple habit helps students score their best in Class 10 boards?',
    spokenQuestion:
      'Tell me honestly. What simple habit helps students score their best in board exams?',
    spokenAfterCorrect:
      'That is right. Small steps every day work best. That is why I put your Day Streak flame right here next to your books button. Every day you finish a topic, open a study file, or do a quiz, your streak grows. And it starts fresh every morning at five.',
    options: [
      { id: 'a', label: 'Studying a little bit every day without stopping', isCorrect: true },
      {
        id: 'b',
        label: 'Studying 15 hours on Sunday, then resting all week',
        isCorrect: false,
        wrongSpokenCompliment:
          'Many students try that, but it is wrong. Studying too much in one day makes you tired. A little bit every day works much better.',
      },
      {
        id: 'c',
        label: 'Saving 20 study files and never opening them',
        isCorrect: false,
        wrongSpokenCompliment:
          'Nice try, though that is wrong. Saved files only help when you open and study a little every day.',
      },
    ],
  },
  {
    id: 'extras-community-youtube',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="extras-vault"]',
    expandExtras: true,
    penKind: 'bracket',
    flowMode: 'explain-first',
    spokenPreExplanation:
      'Look at what opens inside Extras and Community. Here you get Master Smart Studio to ask tough doubts, your shareable sixteen by nine academic certificate, and our Trendz of Shahid YouTube channel. Plus you can launch Quizzes and Flashcards right from Resources and Chapters.',
    question: 'If you have only 10 free minutes tonight, what helps you remember formulas fast?',
    spokenQuestion:
      'If you only have ten free minutes tonight, what here helps you remember formulas fast?',
    spokenAfterCorrect:
      'Exactly. Five minutes with flashcards, short quizzes, and Master AI Studio helps your brain remember fast. Next, let us look at your three daily cards.',
    options: [
      { id: 'a', label: 'Master AI Studio, Flashcards & 10-MCQ Quizzes', isCorrect: true },
      {
        id: 'b',
        label: 'Closing the app and hoping you remember',
        isCorrect: false,
        wrongSpokenCompliment:
          'Good try, though that is wrong. Short quizzes and flashcards in Resources help your brain keep formulas fresh in just minutes.',
      },
      {
        id: 'c',
        label: 'Rewriting only your notebook cover page',
        isCorrect: false,
        wrongSpokenCompliment:
          'Nice try, but that is wrong. Instead, open Master AI Studio right inside this box or jump to Quizzes in Resources.',
      },
    ],
  },
  {
    id: 'kpi-countdown-pace',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="kpi-strip"]',
    penKind: 'underline',
    flowMode: 'ask-first',
    question: 'If you fall sick and miss 2 days of study, what should a good app do?',
    spokenQuestion:
      'Let me ask you this. If you fall sick and miss two days of study, what should a good study app do for you?',
    spokenAfterCorrect:
      'Yes, that is the whole idea behind these three cards. The first card shows days left for your first exam. The middle card shares your left work across those days so your daily goal stays easy. And the last card shows your total progress.',
    options: [
      { id: 'a', label: 'Update your daily goal gently across the days left', isCorrect: true },
      {
        id: 'b',
        label: 'Delete all your saved work back to zero',
        isCorrect: false,
        wrongSpokenCompliment:
          'Oh no, that would be bad, and it is wrong. Goalbeam keeps all your work safe and updates your daily goal gently.',
      },
      {
        id: 'c',
        label: 'Lock your chapters until next Monday',
        isCorrect: false,
        wrongSpokenCompliment:
          'That is wrong. Nothing gets locked. Goalbeam gently adjusts your daily plan so you never feel worried.',
      },
    ],
  },
  {
    id: 'chapters-priority-zones',
    screen: 'chapters',
    targetSelector: '[data-guide-target="chapters-controls"]',
    penKind: 'ring',
    flowMode: 'explain-first',
    spokenPreExplanation:
      'Welcome to the Chapters section. Here you can choose from fifty four Class ten subjects. You can mark each part from Doing to Done, or use Fast Catch Up to tick many parts together. Every chapter also shows a Red, Yellow, or Green color based on exam marks.',
    question: 'With only 3 weeks left for exams, which color chapters should you finish first?',
    spokenQuestion:
      'If only three weeks are left before exams, which color chapters should you finish first?',
    spokenAfterCorrect:
      'Smart choice. Finishing the important Red chapters first saves most of your exam marks. Now let us see our last screen.',
    options: [
      { id: 'a', label: 'Important Red chapters with high marks first', isCorrect: true },
      {
        id: 'b',
        label: 'Start from the smallest low-mark chapter at the end',
        isCorrect: false,
        wrongSpokenCompliment:
          'Nice try, but that is wrong. Always finish the important Red chapters first because they carry the highest exam marks.',
      },
      {
        id: 'c',
        label: 'Never mark any textbook or practice steps',
        isCorrect: false,
        wrongSpokenCompliment:
          'Good guess, though that is wrong. Marking your textbook and practice steps here shows you what still needs work.',
      },
    ],
  },
  {
    id: 'resources-why-best',
    screen: 'resources',
    targetSelector: '[data-guide-target="resources-controls"]',
    penKind: 'underline',
    flowMode: 'ask-first',
    question: 'Ever clicked a book link online and saw a broken page? How does Goalbeam stop that?',
    spokenQuestion:
      'One last question before we finish. Ever clicked a textbook link online and saw an error page? How does Goalbeam stop that before your exam?',
    spokenAfterCorrect:
      'Well done. Look at the buttons at the top here. You get official Sample Papers, Question Banks, Practice Books, and past ten year papers. Every book also has two free official links, e Pathshala and Diksha, with no login needed. Thank you for joining me, and best of luck for Class ten!',
    options: [
      { id: 'a', label: 'Gives 2 free official links (ePathshala & DIKSHA)', isCorrect: true },
      {
        id: 'b',
        label: 'Makes you pay for private guidebooks instead',
        isCorrect: false,
        wrongSpokenCompliment:
          'That is wrong. Goalbeam gives you both e Pathshala and Diksha official links completely free so books always open.',
      },
      {
        id: 'c',
        label: 'Keeps only 1 subject and hides old exam papers',
        isCorrect: false,
        wrongSpokenCompliment:
          'Nice try, though that is wrong. Right here you get sample papers, question banks, past papers, and two free book links together.',
      },
    ],
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface LiveOnScreenGuideProps {
  isOpen: boolean;
  currentScreen: ActiveScreen;
  onNavigateScreen: (screen: ActiveScreen) => void;
  onExpandExtras: () => void;
  onClose: () => void;
}

export const LiveOnScreenGuide: React.FC<LiveOnScreenGuideProps> = ({
  isOpen,
  currentScreen,
  onNavigateScreen,
  onExpandExtras,
  onClose,
}) => {
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [phase, setPhase] = useState<'moving' | 'pre-explaining' | 'paused-mcq' | 'explaining'>('moving');
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [penArrived, setPenArrived] = useState<boolean>(false);
  const [wrongOptionId, setWrongOptionId] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const autoNextTimerRef = useRef<number | null>(null);
  const movePauseTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rafTrackerRef = useRef<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechGenRef = useRef<number>(0);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const ttsPendingRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  const currentStep = LIVE_GUIDE_STEPS[stepIdx] || LIVE_GUIDE_STEPS[0];

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) voicesRef.current = list;
      } catch {}
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, []);

  useEffect(() => {
    return () => {
      ttsCacheRef.current.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      ttsCacheRef.current.clear();
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (autoNextTimerRef.current) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    if (movePauseTimerRef.current) {
      window.clearTimeout(movePauseTimerRef.current);
      movePauseTimerRef.current = null;
    }
    if (rafTrackerRef.current) {
      window.cancelAnimationFrame(rafTrackerRef.current);
      rafTrackerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechGenRef.current += 1;
    setIsSpeaking(false);
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
        activeAudioRef.current.onended = null;
        activeAudioRef.current.onerror = null;
      } catch {}
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  }, []);

  const fetchOrGetCachedTtsUrl = useCallback(async (rawText: string): Promise<string | null> => {
    const clean = sanitizeSpeechText(rawText);
    if (!clean) return null;

    const existing = ttsCacheRef.current.get(clean);
    if (existing) return existing;

    let pending = ttsPendingRef.current.get(clean);
    if (!pending) {
      pending = (async () => {
        try {
          const res = await fetch('/api/guide/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clean, lang: 'en' }),
          });
          if (!res.ok) return null;

          const contentType = res.headers.get('content-type') || '';
          let blob: Blob;
          if (contentType.includes('audio/')) {
            blob = await res.blob();
          } else {
            const data = await res.json();
            if (!data?.success || !data?.audioBase64) return null;
            const binary = atob(data.audioBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i += 1) {
              bytes[i] = binary.charCodeAt(i);
            }
            blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          }
          if (!blob || blob.size === 0) return null;
          const objectUrl = URL.createObjectURL(blob);
          ttsCacheRef.current.set(clean, objectUrl);
          return objectUrl;
        } catch {
          return null;
        } finally {
          ttsPendingRef.current.delete(clean);
        }
      })();
      ttsPendingRef.current.set(clean, pending);
    }
    return pending;
  }, []);

  const pickClearNormalVoice = useCallback((voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined => {
    const isRobotic = (v: SpeechSynthesisVoice) =>
      /espeak|festival|mbrola|flite|speech-dispatcher/i.test(v.name);
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const cleanEnglish = english.filter((v) => !isRobotic(v));
    const pool = cleanEnglish.length > 0 ? cleanEnglish : english;

    return (
      pool.find((v) => /natural|neural|online/i.test(v.name)) ||
      pool.find((v) => /google\s+(us|uk)\s+english/i.test(v.name)) ||
      pool.find((v) => /^(samantha|karen|daniel|moira|tessa|ava|allison|serena)\b/i.test(v.name)) ||
      pool.find((v) => v.lang.toLowerCase() === 'en-us' || v.lang.toLowerCase() === 'en-gb') ||
      pool[0] ||
      voices[0]
    );
  }, []);

  const speakWithCleanBrowserTTS = useCallback(
    (spokenReady: string, myGen: number, finishOnce: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        finishOnce();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const voices =
          voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices();
        const preferred = pickClearNormalVoice(voices);
        const chunks = (spokenReady.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [spokenReady])
          .map((c) => c.trim())
          .filter(Boolean);

        setIsSpeaking(true);
        let idx = 0;

        const speakNextChunk = () => {
          if (speechGenRef.current !== myGen || isMutedRef.current) return;
          if (idx >= chunks.length) {
            finishOnce();
            return;
          }
          const utter = new SpeechSynthesisUtterance(chunks[idx]);
          idx += 1;
          if (preferred) {
            utter.voice = preferred;
            utter.lang = preferred.lang;
          } else {
            utter.lang = 'en-US';
          }
          utter.rate = 0.88;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          utter.onend = () => {
            if (speechGenRef.current === myGen) {
              window.setTimeout(speakNextChunk, 150);
            }
          };
          utter.onerror = () => {
            if (speechGenRef.current === myGen) speakNextChunk();
          };
          window.speechSynthesis.speak(utter);
        };

        speakNextChunk();
      } catch {
        finishOnce();
      }
    },
    [pickClearNormalVoice]
  );

  const speakLine = useCallback(
    (text: string, onDone?: () => void) => {
      if (typeof window === 'undefined' || isMutedRef.current) {
        setIsSpeaking(false);
        onDone?.();
        return;
      }

      stopSpeech();
      const myGen = speechGenRef.current;
      const spokenReady = sanitizeSpeechText(text);

      let finished = false;
      const finishOnce = () => {
        if (finished || speechGenRef.current !== myGen) return;
        finished = true;
        setIsSpeaking(false);
        onDone?.();
      };

      setIsSpeaking(true);

      void (async () => {
        const audioUrl = await fetchOrGetCachedTtsUrl(spokenReady);
        if (speechGenRef.current !== myGen || isMutedRef.current) return;

        if (audioUrl) {
          try {
            const audio = new Audio(audioUrl);
            audio.volume = 0.96;
            audio.preservesPitch = true;
            audio.playbackRate = 0.93;
            activeAudioRef.current = audio;
            audio.onended = () => {
              if (activeAudioRef.current === audio) activeAudioRef.current = null;
              finishOnce();
            };
            audio.onerror = () => {
              if (activeAudioRef.current === audio) activeAudioRef.current = null;
              speakWithCleanBrowserTTS(spokenReady, myGen, finishOnce);
            };
            await audio.play();
            return;
          } catch {
            // Fall through cleanly to clean browser TTS if autoplay blocks Audio element
          }
        }

        if (speechGenRef.current === myGen && !isMutedRef.current) {
          speakWithCleanBrowserTTS(spokenReady, myGen, finishOnce);
        }
      })();
    },
    [fetchOrGetCachedTtsUrl, speakWithCleanBrowserTTS, stopSpeech]
  );

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      stopSpeech();
      setToastMsg(null);
      return;
    }
    setStepIdx(0);
    setWrongOptionId(null);
    setTargetRect(null);
    setPenArrived(false);
    setPhase('moving');
    if (currentScreen !== 'dashboard') {
      onNavigateScreen('dashboard');
    }
  }, [isOpen]);

  const measureElement = useCallback((el: Element | null): TargetRect | null => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const pad = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.max(6, rect.left - pad);
    const top = Math.max(6, rect.top - pad);
    const right = Math.min(vw - 6, rect.right + pad);
    const bottom = Math.min(vh - 6, rect.bottom + pad);
    return {
      top,
      left,
      width: Math.max(40, right - left),
      height: Math.max(32, bottom - top),
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    clearTimers();

    const step = LIVE_GUIDE_STEPS[stepIdx];
    if (!step) return;

    // Warm up studio-quality TTS audio clips in background so speech plays seamlessly with zero lag
    if (!isMutedRef.current) {
      if (step.spokenPreExplanation) void fetchOrGetCachedTtsUrl(step.spokenPreExplanation);
      void fetchOrGetCachedTtsUrl(step.spokenQuestion);
      void fetchOrGetCachedTtsUrl(step.spokenAfterCorrect);
    }

    setPhase('moving');
    setPenArrived(false);
    setWrongOptionId(null);

    if (currentScreen !== step.screen) {
      onNavigateScreen(step.screen);
    }
    if (step.expandExtras) {
      onExpandExtras();
    }

    let cancelled = false;
    let attempts = 0;
    let scrolledOnce = false;

    const locateAndTrack = () => {
      if (cancelled) return;
      const el = document.querySelector(step.targetSelector);

      if (!el && attempts < 25) {
        attempts += 1;
        rafTrackerRef.current = window.requestAnimationFrame(locateAndTrack);
        return;
      }

      if (el) {
        if (!scrolledOnce) {
          scrolledOnce = true;
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          } catch {
            el.scrollIntoView();
          }
        }
        const rect = measureElement(el);
        if (rect) setTargetRect(rect);
      }

      rafTrackerRef.current = window.requestAnimationFrame(locateAndTrack);
    };

    const startTimer = window.setTimeout(() => {
      if (!cancelled) {
        locateAndTrack();
      }
    }, 120);

    // Spotlight lands -> Pen draws right onto the live element -> Explain or Ask
    movePauseTimerRef.current = window.setTimeout(() => {
      if (cancelled) return;
      setPenArrived(true);

      if (step.flowMode === 'explain-first' && step.spokenPreExplanation) {
        setPhase('pre-explaining');
        const revealQuestion = () => {
          if (cancelled) return;
          if (autoNextTimerRef.current) {
            window.clearTimeout(autoNextTimerRef.current);
            autoNextTimerRef.current = null;
          }
          setPhase('paused-mcq');
          speakLine(step.spokenQuestion);
        };

        if (!isMutedRef.current) {
          const wordCount = step.spokenPreExplanation.trim().split(/\s+/).length;
          autoNextTimerRef.current = window.setTimeout(revealQuestion, Math.max(16000, wordCount * 850));
          speakLine(step.spokenPreExplanation, () => {
            if (autoNextTimerRef.current) {
              window.clearTimeout(autoNextTimerRef.current);
            }
            autoNextTimerRef.current = window.setTimeout(revealQuestion, 350);
          });
        } else {
          autoNextTimerRef.current = window.setTimeout(revealQuestion, 950);
        }
      } else {
        setPhase('paused-mcq');
        speakLine(step.spokenQuestion);
      }
    }, 850);

    const handleViewportUpdate = () => {
      const el = document.querySelector(step.targetSelector);
      const rect = measureElement(el);
      if (rect) setTargetRect(rect);
    };

    window.addEventListener('resize', handleViewportUpdate);
    window.addEventListener('scroll', handleViewportUpdate, true);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      clearTimers();
      window.removeEventListener('resize', handleViewportUpdate);
      window.removeEventListener('scroll', handleViewportUpdate, true);
    };
  }, [isOpen, stepIdx]);

  useEffect(() => {
    if (isMuted) stopSpeech();
  }, [isMuted, stopSpeech]);

  const handleCloseGuide = useCallback(() => {
    clearTimers();
    stopSpeech();
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    onNavigateScreen('dashboard');
    onClose();
  }, [clearTimers, stopSpeech, onNavigateScreen, onClose]);

  const handlePickOption = (opt: GuideMCQOption) => {
    if (phase !== 'paused-mcq') return;

    if (autoNextTimerRef.current) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }

    if (!opt.isCorrect) {
      setWrongOptionId(opt.id);
      setShakeCount((c) => c + 1);
      showToast('Nice try — that answer is wrong!');
      if (!isMutedRef.current) {
        playFeedbackTone('wrong');
        speakLine(
          opt.wrongSpokenCompliment ||
            'Nice try, though that one is wrong! Check the gold mark on screen and pick another option.'
        );
      }
      return;
    }

    if (!isMutedRef.current) playFeedbackTone('correct');
    setWrongOptionId(null);
    setToastMsg(null);
    setPhase('explaining');

    const isLast = stepIdx >= LIVE_GUIDE_STEPS.length - 1;
    const advanceNow = () => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      if (isLast) {
        handleCloseGuide();
      } else {
        setStepIdx((prev) => Math.min(LIVE_GUIDE_STEPS.length - 1, prev + 1));
      }
    };

    if (!isMutedRef.current) {
      const wordCount = currentStep.spokenAfterCorrect.trim().split(/\s+/).length;
      autoNextTimerRef.current = window.setTimeout(advanceNow, Math.max(16000, wordCount * 850));
      speakLine(currentStep.spokenAfterCorrect, () => {
        if (autoNextTimerRef.current) {
          window.clearTimeout(autoNextTimerRef.current);
        }
        autoNextTimerRef.current = window.setTimeout(advanceNow, 450);
      });
    } else {
      autoNextTimerRef.current = window.setTimeout(advanceNow, 1100);
    }
  };

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const r = targetRect || { top: vh * 0.2, left: vw * 0.1, width: vw * 0.8, height: 120 };
  const spaceAbove = Math.max(0, r.top - 64);
  const spaceBelow = Math.max(0, vh - (r.top + r.height));
  const dockAtTop = spaceAbove > spaceBelow;
  const penPaths = penArrived ? buildPenPaths(r, currentStep.penKind) : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[120] pointer-events-none select-none"
      role="dialog"
      aria-modal="false"
      aria-label="Interactive Live Website Guide"
    >
      {/* ExamKo-style Single Cutout Spotlight Hole */}
      <div
        className="ek-spot-cutout"
        style={{
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
        }}
      />

      {/* ExamKo-style Animated Gold Hand-Drawn SVG Pen Marks Right on the Live Feature */}
      {penArrived && (
        <svg className="ek-pen-overlay" aria-hidden="true">
          {penPaths.map((d, i) => (
            <path
              key={`${currentStep.id}-pen-${i}`}
              d={d}
              className={`ek-pen-stroke ${
                phase === 'explaining' || phase === 'pre-explaining' ? 'is-pulsing' : ''
              }`}
            />
          ))}
        </svg>
      )}

      {/* Brief Polite Toast on Wrong Option (Vanishes Automatically; Zero AI Speech Wall) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 top-16 sm:top-20 z-[135] px-4 py-2 rounded-xl bg-[#2A1F4D] border border-[#F2C14E]/70 text-[#F1EDFB] text-xs font-extrabold shadow-xl animate-in fade-in pointer-events-none whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {/* ExamKo Folded Corner Pill — Visible ONLY When Card Is Hidden (Moving / Voice Explaining) */}
      {phase !== 'paused-mcq' && (
        <div className="fixed bottom-4 right-4 z-[130] flex items-center gap-1.5 pointer-events-auto">
          <div className="h-11 px-3.5 rounded-full bg-[#7344C9] text-white border-2 border-white/85 shadow-xl flex items-center gap-2 text-xs font-extrabold">
            <Headphones className="w-4 h-4 shrink-0" />
            <span>Guide</span>
            {isSpeaking && (
              <span className="ek-eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="w-11 h-11 rounded-full bg-[#2A1F4D] text-[#F1EDFB] border border-[#C9BEEA]/30 shadow-xl flex items-center justify-center cursor-pointer hover:bg-[#3A2C68] transition-colors"
            title={isMuted ? 'Unmute Voice' : 'Mute Voice'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleCloseGuide}
            aria-label="Exit Website Guide"
            className="w-11 h-11 rounded-full bg-[#2A1F4D] text-[#F1EDFB] border border-[#C9BEEA]/30 shadow-xl flex items-center justify-center cursor-pointer hover:bg-[#3A2C68] transition-colors"
            title="Exit Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ExamKo-style Bar — Strictly Visible ONLY When Asking a Question (Questions + Options Only) */}
      {phase === 'paused-mcq' && (
        <div
          className={`fixed left-0 right-0 z-[130] mx-auto max-w-[480px] pointer-events-auto transition-all duration-200 animate-in fade-in ${
            dockAtTop
              ? 'top-2 sm:top-4 px-2 sm:px-0'
              : 'bottom-0 sm:bottom-3 px-0 sm:px-2'
          }`}
        >
          <div
            className={`bg-[#2A1F4D] text-[#F1EDFB] border border-[#C9BEEA]/25 shadow-2xl px-3.5 py-3 space-y-2.5 ${
              dockAtTop
                ? 'rounded-2xl'
                : 'rounded-t-[18px] sm:rounded-[18px] pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-3'
            }`}
          >
            {/* Top Bar Controls: Animated Dot, Progress Dots, Replay Question, Mute, Close */}
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isSpeaking ? 'bg-[#F2C14E] animate-ping' : 'bg-[#B79CF2]'
                }`}
              />
              <span className="text-[11px] font-extrabold tracking-widest uppercase text-[#F2C14E] tabular-nums">
                Q {stepIdx + 1} / {LIVE_GUIDE_STEPS.length}
              </span>
              <div className="flex items-center gap-1 ml-1">
                {LIVE_GUIDE_STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIdx
                        ? 'w-4 bg-[#F2C14E]'
                        : idx < stepIdx
                        ? 'w-2 bg-emerald-400'
                        : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>

              <div className="flex-1" />

              <button
                type="button"
                onClick={() => speakLine(currentStep.spokenQuestion)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#F1EDFB] flex items-center justify-center cursor-pointer transition-colors"
                title="Replay Question Audio"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#F1EDFB] flex items-center justify-center cursor-pointer transition-colors"
                title={isMuted ? 'Unmute Voice' : 'Mute Voice'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={handleCloseGuide}
                aria-label="Exit Website Guide"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#F1EDFB] flex items-center justify-center cursor-pointer transition-colors"
                title="Exit Guide"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Question Only */}
            <p className="text-[13px] sm:text-sm font-bold text-[#F1EDFB] leading-snug">
              {currentStep.question}
            </p>

            {/* ExamKo Choice Pills — Zero Scrolling */}
            <div
              key={`choices-${stepIdx}-${shakeCount}`}
              className={`grid grid-cols-1 gap-1.5 ${shakeCount > 0 ? 'ek-choice-nudge' : ''}`}
            >
              {currentStep.options.map((opt, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const isWrongPicked = wrongOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePickOption(opt)}
                    className={`w-full min-h-[40px] px-3 py-1.5 rounded-[14px] border text-left text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isWrongPicked
                        ? 'bg-rose-500/25 border-rose-300 text-rose-100'
                        : 'bg-transparent border-[#F1EDFB]/40 text-[#F1EDFB] hover:bg-[#9F7AEA] hover:border-[#9F7AEA] hover:text-[#120E1C]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-white/15 text-[10px] font-black flex items-center justify-center shrink-0">
                        {letter}
                      </span>
                      <span className="leading-snug">{opt.label}</span>
                    </span>
                    {isWrongPicked && (
                      <span className="text-[10px] font-black text-[#F2C14E] shrink-0 whitespace-nowrap">
                        Wrong! Try again
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
