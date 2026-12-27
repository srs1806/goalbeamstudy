import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  BookOpen,
  FileText,
  TrendingUp,
  Home,
  User,
  Sparkles,
  Trophy,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Check,
  Target,
  Calendar,
  MapPin,
  X,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import { FireFlame } from './FireFlame';
import { ScholarBoyAvatar } from './ScholarBoyAvatar';
import {
  fetchGuideSpeechBlob,
  warmUpGuideAudioElement,
  speakFallbackMaleBrowserVoice,
} from '../utils/guideTtsClient';

interface ManualVideoTourProps {
  onProceedToDashboard: () => void;
  isModal?: boolean;
  onClose?: () => void;
}

export type DeviceScreenSize = 'mobile' | 'tablet' | 'desktop';

export interface VideoTourChapter {
  id: string;
  title: string;
  shortTitle: string;
  timestamp: string;
  durationSeconds: number;
  icon: string;
  headline: string;
  stepCallouts: [string, string, string];
  spokenScriptHinglish: string;
  spokenScriptEnglish: string;
  interactionIndex: number;
}

export interface GuideInteractionPrompt {
  id: string;
  stepNumber: number;
  linkedChapterIndex: number;
  questionHinglish: string;
  questionEnglish: string;
  options: { label: string; replyHinglish: string; replyEnglish: string }[];
}

export const TOUR_CHAPTERS: VideoTourChapter[] = [
  {
    id: 'tab_home',
    title: '01. Home, Logo Entrance & Zero-Login',
    shortTitle: 'Home & Entrance',
    timestamp: '00:00',
    durationSeconds: 18,
    icon: '🏠',
    headline: 'Instant Zero-Login Start · Logo Entrance & Daily Streak',
    stepCallouts: [
      'Stage-by-Stage Logo Entrance',
      '1st Paper Countdown & 5:00 AM Streak',
      'Banner Share & Website Guide Row',
    ],
    spokenScriptHinglish:
      'Goalbeam opens straight to your Home workspace with a smooth logo entrance and zero login wall. Track your First Board Paper countdown, 5 AM automatic streak, and one-tap Share modal right here.',
    spokenScriptEnglish:
      'GOALBEAM opens straight to your Home workspace with a smooth logo entrance and zero login wall. Track your first-paper countdown, 5:00 AM streak rollover, and unified Banner + Message Share instantly.',
    interactionIndex: 0,
  },
  {
    id: 'tab_chapters',
    title: '02. Priority Zones & Fast Catch-Up',
    shortTitle: 'Priority Zones',
    timestamp: '00:18',
    durationSeconds: 20,
    icon: '📚',
    headline: 'Red / Yellow / Green Weightage Zones & Permanent Fast Catch-Up',
    stepCallouts: [
      'Red (High Weightage) · Yellow · Green Zones',
      'Clean Reference Book & Competency Stages',
      '54 CBSE Subjects + Always-Visible Fast Catch-Up',
    ],
    spokenScriptHinglish:
      'In Chapters Mastery, get Red, Yellow, and Green Priority Zones across 54 CBSE subjects with clean study stage names. The Fast Catch-Up button stays visible whenever you need it.',
    spokenScriptEnglish:
      'Chapters Mastery highlights Maths, Science, and SST in Red, Yellow, and Green Priority Zones alongside 54 official CBSE subjects, clean study reference stages, personal notes, and an always-visible Fast Catch-Up wizard.',
    interactionIndex: 1,
  },
  {
    id: 'tab_resources',
    title: '03. Official CBSE, NCERT & DIKSHA Links',
    shortTitle: 'Official Vault',
    timestamp: '00:38',
    durationSeconds: 20,
    icon: '📑',
    headline: 'Direct Official CBSE, NCERT & DIKSHA Links · SST Map Atlas Inside SST',
    stepCallouts: [
      'Real Links to 10 Official Portals',
      'Direct Official SQPs, PYQs & NCERT PDFs',
      'Visual India Map Atlas Inside SST',
    ],
    spokenScriptHinglish:
      'In Resources Vault, every official CBSE, NCERT, ePathshala, and Diksha portal opens directly via real links. The Visual India Map Atlas is available right inside the Social Science subject.',
    spokenScriptEnglish:
      'Every CBSE, NCERT, and DIKSHA portal, sample paper, and past paper opens directly via real official links. The Visual India Map Atlas now lives right inside the Social Science subject.',
    interactionIndex: 2,
  },
  {
    id: 'tab_practice',
    title: '04. Digraj Singh Rajput SST Test Arena',
    shortTitle: 'Digraj SST Test',
    timestamp: '00:58',
    durationSeconds: 18,
    icon: '🎯',
    headline: 'Dedicated Digraj Singh Rajput SST Tests · Untimed & Deep Focus',
    stepCallouts: [
      'Chapter-Wise or Book-Wise SST Practice',
      'History, Geography, Civics & Economics',
      'Untimed Mastery + Instant Explanations',
    ],
    spokenScriptHinglish:
      'Practice Arena is dedicated to Digraj Singh Rajput Social Science Tests. Pick any chapter or book across History, Geography, Civics, and Economics, and practice calmly without timer stress.',
    spokenScriptEnglish:
      'Practice Arena is cleanly dedicated to Digraj Singh Rajput Social Science Tests across History, Geography, Civics, and Economics — chapter-wise or book-wise, untimed with instant explanations.',
    interactionIndex: 3,
  },
  {
    id: 'tab_planner',
    title: '05. Board Exam Date-Sheet & Countdown',
    shortTitle: 'Date-Sheet',
    timestamp: '01:16',
    durationSeconds: 18,
    icon: '🗓️',
    headline: 'Official Exam Date-Sheet & Automatic Subject Countdowns',
    stepCallouts: [
      'All Class 10 CBSE Exam Dates in One Place',
      'Live Days-Left Badges Per Subject',
      'Syllabus Readiness Connected Live',
    ],
    spokenScriptHinglish:
      'In the Smart Date-Sheet Planner, keep all your CBSE Board exam dates, days remaining per subject, and syllabus readiness organized in one clean view.',
    spokenScriptEnglish:
      'Keep your CBSE Class 10 board exam dates organized in one crisp Exam Date-Sheet workspace with live days-left badges and syllabus readiness per paper.',
    interactionIndex: 4,
  },
  {
    id: 'tab_mastery_insights',
    title: '06. Syllabus Analytics & Cross-Device Sync',
    shortTitle: 'Analytics & Sync',
    timestamp: '01:34',
    durationSeconds: 18,
    icon: '📈',
    headline: 'Subject-Wise Progress Analytics, Priority Matrix & Cloud Backup',
    stepCallouts: [
      'Trajectory Graph & Priority Zones',
      'Insights Focus Topics Per Subject',
      'Google Account Live Cross-Device Sync',
    ],
    spokenScriptHinglish:
      'Insights shows your focus topics, trajectory graph, and mastery pace for every subject. With Google cloud sync, your entire syllabus stays safe across all your devices.',
    spokenScriptEnglish:
      'Inspect trajectory charts, priority zone breakdowns, and focus topics inside Insights, backed by one-tap Google cross-device sync and offline JSON backup.',
    interactionIndex: 4,
  },
  {
    id: 'tab_why_best',
    title: '07. Official CBSE Mediums & Why GOALBEAM',
    shortTitle: 'Why Only GOALBEAM',
    timestamp: '01:52',
    durationSeconds: 20,
    icon: '⭐',
    headline: '3 Official CBSE Mediums, In-App Syllabus & Why GOALBEAM Leads',
    stepCallouts: [
      'English, Hindi & Urdu CBSE Exam Mediums',
      'In-App Syllabus Guides & Dusk / Pearl Modes',
      '100% Free · Zero Ads · Offline PWA',
    ],
    spokenScriptHinglish:
      'In Settings, choose official CBSE mediums — English, Hindi, or Urdu — switch between Dusk and Pearl themes, install Goalbeam directly, or send feedback using the Contact Us form.',
    spokenScriptEnglish:
      'Choose directly between CBSE official English, Hindi, and Urdu study mediums, read syllabus guides inside the app, switch cleanly between Dusk and Pearl modes, and study 100% offline-ready and free forever.',
    interactionIndex: 5,
  },
];

export const GUIDE_INTERACTIONS: GuideInteractionPrompt[] = [
  {
    id: 'qa_1_home',
    stepNumber: 1,
    linkedChapterIndex: 0,
    questionHinglish: 'Q1: Rozana GOALBEAM kholte hi aap kaunsa feature sabse pehle use karoge?',
    questionEnglish: 'Q1: What will you check first when GOALBEAM opens on the Home screen?',
    options: [
      {
        label: 'Live Board Exam Countdown',
        replyHinglish: 'Badhiya! First Paper Countdown aur 5:00 AM streak aapki daily speed track rakhega.',
        replyEnglish: 'Great choice! Your live countdown and 5:00 AM streak keep daily pace crystal clear.',
      },
      {
        label: 'Zero-Form Instant Study',
        replyHinglish: 'Bilkul! Bina kisi lambe signup ke aap ek second me chapters track kar sakte hain, aur jab chahein Google se sync kar sakte hain.',
        replyEnglish: 'Exact highlight! Jump straight into tracking without friction, and connect Google anytime for live sync.',
      },
      {
        label: 'Today’s Section Targets',
        replyHinglish: 'Smart! Home screen har subah aapke bache hue chapters ki targeted list dikhata hai.',
        replyEnglish: 'Smart pick! Home targets show your next priority chapters automatically.',
      },
    ],
  },
  {
    id: 'qa_2_zones',
    stepNumber: 2,
    linkedChapterIndex: 1,
    questionHinglish: 'Q2: Maths, Science & SST me aap kaunse Priority Zone se start karoge?',
    questionEnglish: 'Q2: Which weightage Priority Zone fits your prep strategy best?',
    options: [
      {
        label: 'Red Zone (High Weightage)',
        replyHinglish: 'Toppers choice! Red Zone chapters sabse zyada board marks cover karte hain.',
        replyEnglish: 'Toppers pick! Red Zone chapters carry the highest exam weightage.',
      },
      {
        label: 'Yellow Zone (Medium Priority)',
        replyHinglish: 'Balanced approach! Yellow chapters steady marks aur core concepts strong karte hain.',
        replyEnglish: 'Balanced approach! Yellow chapters lock in reliable mid-weightage marks.',
      },
      {
        label: 'Fast Catch-Up + Green Zone',
        replyHinglish: 'Fast momentum! Always-visible Fast Catch-Up se chapters minutes me update karein.',
        replyEnglish: 'Quick momentum! Always-visible Fast Catch-Up updates completed stages in seconds.',
      },
    ],
  },
  {
    id: 'qa_3_mirrors',
    stepNumber: 3,
    linkedChapterIndex: 2,
    questionHinglish: 'Q3: Resources Vault me aapko sabse bada upgrade kaunsa laga?',
    questionEnglish: 'Q3: Which upgrade in the In-App Resources Vault helps you most?',
    options: [
      {
        label: 'Real Official Portal Links',
        replyHinglish: 'Spot on! All official CBSE, NCERT, ePathshala, and Diksha links open directly.',
        replyEnglish: 'Spot on! Every official CBSE, NCERT, and DIKSHA portal opens directly via real links.',
      },
      {
        label: 'Visual India SST Map Atlas',
        replyHinglish: '5 guaranteed marks! High-res India Map images aur checklist ek saath milte hain.',
        replyEnglish: 'Guaranteed marks! High-res India map images and syllabus checklists stay together.',
      },
      {
        label: 'Official 2026-27 SQPs & PYQs',
        replyHinglish: 'Exam-ready Vault! Verified sample papers aur marking schemes bina bhatke padhein.',
        replyEnglish: 'Exam-ready! Read sample papers and marking guides directly inside the app.',
      },
    ],
  },
  {
    id: 'qa_4_practice',
    stepNumber: 4,
    linkedChapterIndex: 3,
    questionHinglish: 'Q4: Social Science me aap Digraj Singh Rajput Test kaise lagana pasand karoge?',
    questionEnglish: 'Q4: How will you practice Social Science in the Digraj Singh Rajput Test Arena?',
    options: [
      {
        label: 'Specific SST Chapter',
        replyHinglish: 'Focused revision! Ek chapter chunein aur har question ka explanation padhein.',
        replyEnglish: 'Focused mastery! Pick any single chapter and review every explanation cleanly.',
      },
      {
        label: 'Book-Wise (History / Geo / Pol / Eco)',
        replyHinglish: 'Super effective! Poori textbook ek saath revise karke board accuracy strong karein.',
        replyEnglish: 'High-impact practice! Test an entire SST textbook in one untimed flow.',
      },
      {
        label: 'All 4 SST Books Together',
        replyHinglish: 'Full-syllabus confidence! Bina timer pressure ke apni taiyari check karein.',
        replyEnglish: 'Full-syllabus confidence without timer stress!',
      },
    ],
  },
  {
    id: 'qa_5_planner_insights',
    stepNumber: 5,
    linkedChapterIndex: 4,
    questionHinglish: 'Q5: Exam dates aur progress track karne ke liye aap kya use karoge?',
    questionEnglish: 'Q5: How will you track exam dates and chapter readiness?',
    options: [
      {
        label: 'Exam Date-Sheet Countdown',
        replyHinglish: 'Stress-free schedule! Board exam dates aur bache hue din ek jagah dekhein.',
        replyEnglish: 'Clear pacing! Live days-left badges aligned with your CBSE exam dates.',
      },
      {
        label: 'Insights Analytics & Zones',
        replyHinglish: 'Smart revision! Focus topics aur subject pace dekh kar weak areas sudhaarein.',
        replyEnglish: 'Smart mastery! Spot focus topics and priority zones at a glance.',
      },
      {
        label: 'Cross-Device Cloud Sync',
        replyHinglish: 'Safe forever! Phone ya laptop par apna poora board progress synced rakhein.',
        replyEnglish: 'Synced anywhere! Keep your progress backed up across all devices.',
      },
    ],
  },
  {
    id: 'qa_6_why_best',
    stepNumber: 6,
    linkedChapterIndex: 6,
    questionHinglish: 'Q6: Aapke hisaab se ONLY GOALBEAM sabse best kyun hai?',
    questionEnglish: 'Q6: Why does GOALBEAM stand above every other Class 10 study app?',
    options: [
      {
        label: 'Official Links & Visual SST Maps',
        replyHinglish: 'Direct official CBSE, NCERT, ePathshala, and Diksha links plus the Visual India Map Atlas inside Social Science!',
        replyEnglish: 'Verified sources! Direct official CBSE, NCERT, and DIKSHA links plus the SST Map Atlas inside Social Science.',
      },
      {
        label: 'Zero Login & Zero Paywall',
        replyHinglish: '100% student-first! Koi paywall ya forced account nahi — poora board toolkit hamesha free.',
        replyEnglish: '100% student-first! Every single board feature stays free with zero login walls.',
      },
      {
        label: '3 CBSE Mediums & Offline PWA',
        replyHinglish: 'Exam accurate! English, Hindi & Urdu mediums, 54 subjects aur offline PWA hamesha ready.',
        replyEnglish: 'Built for CBSE! English, Hindi & Urdu mediums, 54 subjects, and offline PWA.',
      },
    ],
  },
];

const TOTAL_DURATION_SECONDS = TOUR_CHAPTERS.reduce((sum, ch) => sum + ch.durationSeconds, 0);

const formatRuntime = (secs: number) => {
  const clean = Math.max(0, Math.floor(secs));
  const m = Math.floor(clean / 60);
  const s = clean % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const ManualVideoTour: React.FC<ManualVideoTourProps> = ({
  onProceedToDashboard,
  isModal = false,
  onClose,
}) => {
  const [scriptLanguage, setScriptLanguage] = useState<'hinglish' | 'english'>('hinglish');
  const [currentChapterIndex, setCurrentChapterIndex] = useState<number>(0);
  const [chapterElapsed, setChapterElapsed] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, number>>({});
  const [lastOptionReply, setLastOptionReply] = useState<string | null>(null);

  const advanceTimeoutRef = useRef<number | null>(null);
  const playbackRateRef = useRef(playbackSpeed);
  playbackRateRef.current = playbackSpeed;

  const isMutedRef = useRef(isAudioMuted);
  isMutedRef.current = isAudioMuted;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const speechAbortRef = useRef<AbortController | null>(null);
  const fallbackCancelRef = useRef<(() => void) | null>(null);
  const speechGenIdRef = useRef<number>(0);
  const speechActiveRef = useRef<boolean>(false);
  const speechStartedAtRef = useRef<number>(0);
  const waitingForSpeechEndRef = useRef<boolean>(false);

  const currentChapter = TOUR_CHAPTERS[currentChapterIndex] || TOUR_CHAPTERS[0];
  const activeInteractionIdx = currentChapter.interactionIndex;
  const currentInteraction = GUIDE_INTERACTIONS[activeInteractionIdx] || GUIDE_INTERACTIONS[0];
  const selectedOptIdx = selectedOptions[activeInteractionIdx];

  const totalElapsedSeconds = useMemo(() => {
    const prior = TOUR_CHAPTERS.slice(0, currentChapterIndex).reduce((acc, ch) => acc + ch.durationSeconds, 0);
    return prior + chapterElapsed;
  }, [currentChapterIndex, chapterElapsed]);

  const chapterProgressPct = Math.min(100, (chapterElapsed / currentChapter.durationSeconds) * 100);

  const activeSubStep: 0 | 1 | 2 = useMemo(() => {
    const ratio = chapterElapsed / currentChapter.durationSeconds;
    if (ratio < 0.34) return 0;
    if (ratio < 0.68) return 1;
    return 2;
  }, [chapterElapsed, currentChapter.durationSeconds]);

  const advanceToNextScene = () => {
    waitingForSpeechEndRef.current = false;
    if (currentChapterIndex < TOUR_CHAPTERS.length - 1) {
      setCurrentChapterIndex((idx) => Math.min(TOUR_CHAPTERS.length - 1, idx + 1));
      setChapterElapsed(0);
      setLastOptionReply(null);
    } else {
      setIsPlaying(false);
      setChapterElapsed(currentChapter.durationSeconds);
    }
  };

  const cancelSpeech = () => {
    speechGenIdRef.current += 1;
    speechActiveRef.current = false;
    waitingForSpeechEndRef.current = false;
    if (speechAbortRef.current) {
      speechAbortRef.current.abort();
      speechAbortRef.current = null;
    }
    if (fallbackCancelRef.current) {
      try {
        fallbackCancelRef.current();
      } catch {}
      fallbackCancelRef.current = null;
    }
    const el = audioRef.current;
    if (el) {
      try {
        el.onended = null;
        el.onerror = null;
        el.pause();
      } catch {}
    }
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  };

  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const el = new Audio();
    el.preload = 'auto';
    audioRef.current = el;
    return () => {
      try {
        el.pause();
      } catch {}
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = Math.max(0.85, Math.min(1.35, playbackSpeed));
    }
  }, [playbackSpeed]);

  const speakText = (text: string, forceSpeak = false) => {
    if (typeof window === 'undefined') return;
    if (isMutedRef.current && !forceSpeak) return;

    cancelSpeech();
    const myGenId = speechGenIdRef.current;
    speechActiveRef.current = true;
    speechStartedAtRef.current = Date.now();
    const lang = scriptLanguage === 'hinglish' ? 'hinglish' : 'en';
    const stepKey = `video-${TOUR_CHAPTERS[currentChapterIndex]?.id || 'scene'}`;
    const abortCtrl = new AbortController();
    speechAbortRef.current = abortCtrl;

    const markSpeechFinished = () => {
      if (speechGenIdRef.current !== myGenId) return;
      speechActiveRef.current = false;
      if (waitingForSpeechEndRef.current) {
        waitingForSpeechEndRef.current = false;
        window.setTimeout(() => {
          if (speechGenIdRef.current === myGenId) {
            advanceToNextScene();
          }
        }, 450);
      }
    };

    warmUpGuideAudioElement(audioRef.current);

    void (async () => {
      try {
        const blob = await fetchGuideSpeechBlob(lang, stepKey, text, abortCtrl.signal);
        if (speechGenIdRef.current !== myGenId || abortCtrl.signal.aborted) return;
        const el = audioRef.current;
        if (!el) {
          markSpeechFinished();
          return;
        }

        const blobUrl = URL.createObjectURL(blob);
        activeBlobUrlRef.current = blobUrl;
        el.src = blobUrl;
        el.volume = 0.96;
        el.muted = false;
        el.playbackRate = Math.max(0.85, Math.min(1.35, playbackRateRef.current));
        el.onended = () => markSpeechFinished();
        el.onerror = () => {
          if (speechGenIdRef.current !== myGenId) return;
          fallbackCancelRef.current = speakFallbackMaleBrowserVoice(text, lang, {
            onEnd: () => markSpeechFinished(),
            onUnavailable: () => markSpeechFinished(),
          });
        };
        await el.play();
      } catch (err: any) {
        if (err?.name === 'AbortError' || speechGenIdRef.current !== myGenId) return;
        fallbackCancelRef.current = speakFallbackMaleBrowserVoice(text, lang, {
          onEnd: () => markSpeechFinished(),
          onUnavailable: () => markSpeechFinished(),
        });
      }
    })();
  };

  useEffect(() => {
    return () => {
      cancelSpeech();
      if (advanceTimeoutRef.current) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      cancelSpeech();
      return;
    }

    const tickInterval = window.setInterval(() => {
      setChapterElapsed((prev) => {
        const next = prev + 0.1 * playbackRateRef.current;
        if (next >= currentChapter.durationSeconds) {
          const speechElapsedMs = Date.now() - speechStartedAtRef.current;
          // Hold scene cleanly until active narration finishes (capped at 45s safety)
          if (!isMutedRef.current && speechActiveRef.current && speechElapsedMs < 45000) {
            waitingForSpeechEndRef.current = true;
            return Math.max(0, currentChapter.durationSeconds - 0.1);
          }
          waitingForSpeechEndRef.current = false;
          if (currentChapterIndex < TOUR_CHAPTERS.length - 1) {
            setCurrentChapterIndex((idx) => Math.min(TOUR_CHAPTERS.length - 1, idx + 1));
            setLastOptionReply(null);
            return 0;
          } else {
            setIsPlaying(false);
            return currentChapter.durationSeconds;
          }
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(tickInterval);
  }, [isPlaying, currentChapterIndex, currentChapter.durationSeconds]);

  useEffect(() => {
    if (!isPlaying) return;
    const text =
      scriptLanguage === 'hinglish'
        ? currentChapter.spokenScriptHinglish
        : currentChapter.spokenScriptEnglish;
    speakText(text);
  }, [isPlaying, currentChapterIndex, scriptLanguage]);

  useEffect(() => {
    if (isAudioMuted) cancelSpeech();
  }, [isAudioMuted]);

  const selectChapter = (idx: number, autoPlay = true) => {
    if (advanceTimeoutRef.current) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    const safeIdx = Math.max(0, Math.min(TOUR_CHAPTERS.length - 1, idx));
    setCurrentChapterIndex(safeIdx);
    setChapterElapsed(0);
    setLastOptionReply(null);
    setIsPlaying(autoPlay);
  };

  const handleChooseOption = (optIndex: number) => {
    const opt = currentInteraction.options[optIndex];
    if (!opt) return;

    setSelectedOptions((prev) => ({
      ...prev,
      [activeInteractionIdx]: optIndex,
    }));

    const replyText = scriptLanguage === 'hinglish' ? opt.replyHinglish : opt.replyEnglish;
    setLastOptionReply(replyText);

    if (!isAudioMuted) {
      speakText(replyText);
    }

    if (advanceTimeoutRef.current) {
      window.clearTimeout(advanceTimeoutRef.current);
    }
    if (currentChapterIndex < TOUR_CHAPTERS.length - 1) {
      advanceTimeoutRef.current = window.setTimeout(() => {
        setCurrentChapterIndex((prev) => Math.min(TOUR_CHAPTERS.length - 1, prev + 1));
        setChapterElapsed(0);
        setLastOptionReply(null);
        setIsPlaying(true);
      }, 2400);
    }
  };

  const handleReplayScene = () => {
    setChapterElapsed(0);
    setLastOptionReply(null);
    setIsPlaying(true);
    speakText(
      scriptLanguage === 'hinglish'
        ? currentChapter.spokenScriptHinglish
        : currentChapter.spokenScriptEnglish,
      true
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="keep-dark-surface rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-2xl">
        {/* Minimal Video Player Top Bar — Only Video Controls & Close */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Logo size="sm" className="w-7 h-7 rounded-full shrink-0" />
            <span className="text-xs sm:text-sm font-black tracking-tight text-white truncate">
              <span className="brand-wordmark brand-wordmark-on-dark">GOALBEAM</span>{' '}
              <span className="text-slate-300 font-semibold">· Website Video Guide</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setScriptLanguage('hinglish')}
                className={`px-2 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  scriptLanguage === 'hinglish'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Hinglish
              </button>
              <button
                type="button"
                onClick={() => setScriptLanguage('english')}
                className={`px-2 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  scriptLanguage === 'english'
                    ? 'bg-cyan-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
            </div>

            <select
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
              className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-semibold text-white cursor-pointer focus:outline-none"
              aria-label="Playback speed"
            >
              <option value={0.85}>0.85x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
            </select>

            <button
              type="button"
              onClick={() => setIsAudioMuted((m) => !m)}
              className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                isAudioMuted
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
              }`}
              title={isAudioMuted ? 'Unmute Voiceover' : 'Mute Voiceover'}
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Video Guide"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Full-Width Smooth Video Stage */}
        <div
          onClick={() => {
            if (
              currentChapterIndex === TOUR_CHAPTERS.length - 1 &&
              chapterElapsed >= currentChapter.durationSeconds - 0.3
            ) {
              selectChapter(0, true);
            } else {
              setIsPlaying((p) => !p);
            }
          }}
          title="Click video to Play / Pause"
          className="relative px-3.5 sm:px-6 pt-4 pb-3 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.14),_#020617_70%)] cursor-pointer select-none space-y-3"
        >
          {/* Scene Title & Active Step Banner */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base shrink-0">{currentChapter.icon}</span>
              <h3 className="text-xs sm:text-base font-extrabold text-white truncate">
                {currentChapter.headline}
              </h3>
            </div>
            <span className="text-[11px] font-bold text-cyan-300 shrink-0 whitespace-nowrap">
              {currentChapter.stepCallouts[activeSubStep]}
            </span>
          </div>

          {/* Animated Mock App Frame inside Video */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Logo size="sm" className="w-6 h-6 rounded-full" />
                <span className="text-xs font-extrabold text-white tracking-tight">GOALBEAM ⚡</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span className="flex items-center gap-1 text-amber-300">
                  <FireFlame size="xs" showEmbers={false} />
                  <span className="tabular-nums">14d Streak</span>
                </span>
                <ScholarBoyAvatar size="xs" />
              </div>
            </div>

            <div className="p-3.5 sm:p-5 min-h-[210px] sm:min-h-[235px] flex flex-col justify-center text-xs">
              {/* SCENE 0: HOME + LOGO ENTRANCE */}
              {currentChapterIndex === 0 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-cyan-300">Stage-by-Stage Logo Entrance · Zero Signup Wall</span>
                    <span className="text-[11px] text-emerald-400 font-bold">Instant Open ✓</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div
                      className={`p-3 rounded-xl bg-slate-950/90 border transition-all duration-300 ${
                        activeSubStep === 1 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="text-[11px] text-slate-400 block">1st Board Paper Countdown</span>
                      <div className="text-lg font-black text-amber-400 font-mono tabular-nums mt-0.5">
                        90 Days Left
                      </div>
                      <span className="text-[11px] text-cyan-300">5:00 AM Auto Streak Active</span>
                    </div>
                    <div
                      className={`p-3 rounded-xl bg-slate-950/90 border transition-all duration-300 ${
                        activeSubStep === 2 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="text-[11px] text-slate-400 block">Live Rank &amp; Guide Button</span>
                      <div className="text-lg font-black text-emerald-400 font-mono tabular-nums mt-0.5">
                        68% Completed
                      </div>
                      <span className="text-[11px] text-slate-300">16:9 Flex Certificate + Guide Row</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SCENE 1: PRIORITY ZONES + FAST CATCH-UP */}
              {currentChapterIndex === 1 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`grid grid-cols-3 gap-2 text-[11px] font-bold transition-all duration-300 ${
                      activeSubStep === 0 ? 'ring-2 ring-cyan-400/40 rounded-xl p-1 bg-slate-950/60' : ''
                    }`}
                  >
                    <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-300">
                      🔴 Red Zone
                      <span className="block font-normal text-[10px] text-rose-200/80">High Weightage &amp; Hard</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-300">
                      🟡 Yellow Zone
                      <span className="block font-normal text-[10px] text-amber-200/80">Medium Weightage</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300">
                      🟢 Green Zone
                      <span className="block font-normal text-[10px] text-emerald-200/80">Easy Scoring Chapters</span>
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all duration-300 ${
                      activeSubStep >= 1 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-white">
                      Clean Study Reference Stages: NCERT · Reference Book · PYQs · Competency
                    </span>
                    <span className="text-[11px] text-cyan-300 font-bold shrink-0">Fast Catch-Up Always On</span>
                  </div>
                </div>
              )}

              {/* SCENE 2: IN-APP RESOURCES + VISUAL SST MAP ATLAS */}
              {currentChapterIndex === 2 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Real Official CBSE, NCERT &amp; DIKSHA Links</span>
                      <span className="text-[11px] text-emerald-400 font-bold">Direct Links ✓</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                      <div className="py-1.5 rounded bg-cyan-500/20 text-cyan-300">9 CBSE Portals</div>
                      <div className="py-1.5 rounded bg-emerald-500/20 text-emerald-300">NCERT &amp; Notes</div>
                      <div className="py-1.5 rounded bg-amber-500/20 text-amber-300">SQPs &amp; PYQs</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div
                      className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                        activeSubStep === 1 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Visual India SST Map Atlas</span>
                      </span>
                      <span className="text-emerald-400 text-[11px] font-bold">Zoom Maps ✓</span>
                    </div>
                    <div
                      className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                        activeSubStep === 2 ? 'border-blue-400 ring-2 ring-blue-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="text-slate-200 font-semibold">Print / Save Any Guide as PDF</span>
                      <span className="text-cyan-300 text-[11px] font-bold">Built-In ✓</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SCENE 3: DIGRAJ SINGH RAJPUT SST TEST ARENA */}
              {currentChapterIndex === 3 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-white">DIGRAJ SINGH RAJPUT SST Test · Untimed</span>
                    <span className="font-mono text-cyan-300 font-bold">Chapter / Book</span>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep === 1 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <p className="font-semibold text-white">Pick any SST chapter or textbook (History, Geography, Civics, Economics):</p>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold">
                        ✓ Instant Detailed Explanations
                      </div>
                      <div className="p-2 rounded bg-slate-800 border border-slate-700 text-slate-300">
                        Zero Timer Stress
                      </div>
                    </div>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="text-amber-300 font-semibold">CBSE Board Marking Pattern</span>
                    <span className="text-[11px] font-bold text-white">In-App ✓</span>
                  </div>
                </div>
              )}

              {/* SCENE 4: EXAM DATE-SHEET PLANNER */}
              {currentChapterIndex === 4 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-300">
                  <div
                    className={`p-3.5 rounded-xl bg-slate-950/90 border space-y-1.5 transition-all duration-300 ${
                      activeSubStep <= 1 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span>CBSE Exam Date-Sheet</span>
                      </span>
                      <span className="text-[11px] text-amber-300 font-bold">Live Countdown</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Add your official board exam dates and monitor days remaining for every subject at a glance.
                    </p>
                  </div>
                  <div
                    className={`p-3.5 rounded-xl bg-slate-950/90 border space-y-1.5 transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-300">Syllabus Readiness</span>
                      <span className="font-mono text-white font-bold">Auto Synced</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Combines upcoming exam gap days with chapter completion progress cleanly.
                    </p>
                  </div>
                </div>
              )}

              {/* SCENE 5: INSIGHTS ANALYTICS + CLOUD SYNC */}
              {currentChapterIndex === 5 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep <= 1 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>Syllabus Insights &amp; Cross-Device Sync</span>
                      </span>
                      <span className="text-[11px] text-emerald-400 font-bold">Auto Saved ✓</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono">
                      <div className="p-1.5 rounded bg-slate-900 text-white">Overall %</div>
                      <div className="p-1.5 rounded bg-slate-900 text-cyan-300">Focus Topics</div>
                      <div className="p-1.5 rounded bg-slate-900 text-emerald-300">Cloud Sync</div>
                    </div>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="text-slate-200 flex items-center gap-1.5 font-semibold">
                      <TrendingUp className="w-4 h-4 text-cyan-400" />
                      <span>Multi-Line Subject Analytics · Dynamic SEO · Offline PWA</span>
                    </span>
                    <span className="text-cyan-300 font-bold text-[11px]">Ready ✓</span>
                  </div>
                </div>
              )}

              {/* SCENE 6: 3 CBSE MEDIUMS & WHY ONLY GOALBEAM IS BEST */}
              {currentChapterIndex === 6 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div
                      className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                        activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="font-bold text-white block">3 Official CBSE Study Mediums</span>
                      <span className="text-[11px] text-cyan-300 block">
                        English · Hindi · Urdu + In-App Syllabus + 5 Signature Themes
                      </span>
                    </div>
                    <div
                      className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                        activeSubStep >= 1 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Why ONLY GOALBEAM Is Best</span>
                      </span>
                      <span className="text-[11px] text-slate-200 block">
                        54 CBSE Subjects + In-App Vault + Visual SST Maps + Digraj Tests + Cloud Sync — 100% Free
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Nav Highlight Strip inside Video */}
            <div className="px-2 py-1.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between text-[10px] font-semibold">
              {[
                { label: 'Home', icon: Home, activeOn: [0] },
                { label: 'Chapters', icon: BookOpen, activeOn: [1] },
                { label: 'Resources', icon: FileText, activeOn: [2] },
                { label: 'Digraj SST', icon: Target, activeOn: [3] },
                { label: 'Date-Sheet', icon: Calendar, activeOn: [4] },
                { label: 'Insights', icon: TrendingUp, activeOn: [5] },
                { label: 'Settings', icon: User, activeOn: [6] },
              ].map((navItem) => {
                const NavIcon = navItem.icon;
                const isActive = navItem.activeOn.includes(currentChapterIndex);
                return (
                  <div
                    key={navItem.label}
                    className={`flex-1 flex flex-col items-center py-0.5 rounded transition-colors ${
                      isActive ? 'text-cyan-400 font-bold' : 'text-slate-500'
                    }`}
                  >
                    <NavIcon className="w-3.5 h-3.5" />
                    <span className="mt-0.5 truncate">{navItem.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Segmented Smooth Timeline Bar + Spoken Caption Line */}
          <div className="space-y-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1" role="progressbar" aria-label="Video timeline">
              {TOUR_CHAPTERS.map((chap, idx) => {
                const fillPct =
                  idx < currentChapterIndex
                    ? 100
                    : idx === currentChapterIndex
                    ? chapterProgressPct
                    : 0;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => selectChapter(idx, true)}
                    style={{ flexGrow: chap.durationSeconds }}
                    title={chap.title}
                    className="relative h-2 rounded-full bg-slate-800 overflow-hidden cursor-pointer hover:h-2.5 transition-all"
                  >
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-[width] duration-150"
                      style={{ width: `${fillPct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-start justify-between gap-3">
              <p className="text-xs text-slate-200 leading-relaxed flex-1">
                {scriptLanguage === 'hinglish'
                  ? currentChapter.spokenScriptHinglish
                  : currentChapter.spokenScriptEnglish}
              </p>
              <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                {formatRuntime(totalElapsedSeconds)} / {formatRuntime(TOTAL_DURATION_SECONDS)}
              </span>
            </div>
          </div>
        </div>

        {/* Clean 2-Row Interactive Choice Bar (Strictly 2-3 Options, ZERO Typing / ZERO Clutter) */}
        <div className="px-3.5 sm:px-6 py-3 bg-slate-900/95 border-t border-slate-800 space-y-2">
          {/* Row 1: Guide Question + Instant Confirmation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <p className="text-xs sm:text-sm font-bold text-white">
              {scriptLanguage === 'hinglish'
                ? currentInteraction.questionHinglish
                : currentInteraction.questionEnglish}
            </p>
            <span className="text-[11px] font-semibold text-cyan-300 shrink-0 tabular-nums">
              Step {currentInteraction.stepNumber} of {GUIDE_INTERACTIONS.length}
            </span>
          </div>

          {/* Row 2: 3 Clickable Options in 1 Clean Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {currentInteraction.options.map((opt, idx) => {
              const isSelected = selectedOptIdx === idx;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleChooseOption(idx)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold text-left cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-md'
                      : 'bg-slate-950 text-slate-100 border-slate-700 hover:border-cyan-400 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {lastOptionReply && (
            <p className="text-xs font-semibold text-emerald-300 animate-in fade-in duration-200">
              {lastOptionReply}
            </p>
          )}
        </div>

        {/* Minimal Video Playback Footer Bar */}
        <div className="px-3.5 sm:px-6 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (
                  currentChapterIndex === TOUR_CHAPTERS.length - 1 &&
                  chapterElapsed >= currentChapter.durationSeconds - 0.3
                ) {
                  selectChapter(0, true);
                } else {
                  setIsPlaying((p) => !p);
                }
              }}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{totalElapsedSeconds > 0 && totalElapsedSeconds < TOTAL_DURATION_SECONDS ? 'Resume' : 'Play Video'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={currentChapterIndex === 0}
              onClick={() => selectChapter(Math.max(0, currentChapterIndex - 1), true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={handleReplayScene}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-300 cursor-pointer transition-colors"
              title="Replay Scene"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={currentChapterIndex === TOUR_CHAPTERS.length - 1}
              onClick={() => selectChapter(Math.min(TOUR_CHAPTERS.length - 1, currentChapterIndex + 1), true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onProceedToDashboard}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 hover:brightness-110 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all"
          >
            <span>Start Studying in GOALBEAM</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
