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
  TreeDeciduous,
  MapPin,
  X,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import { FireFlame } from './FireFlame';
import { ScholarBoyAvatar } from './ScholarBoyAvatar';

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
    headline: 'Instant Zero-Login Start · 3D Logo Entrance & Daily Streak',
    stepCallouts: [
      'Stage-by-Stage Logo Entrance',
      '1st Paper Countdown & 5:00 AM Streak',
      'Live Ranks & Website Guide Row',
    ],
    spokenScriptHinglish:
      'GOALBEAM bina kisi login wall ke smooth logo entrance ke saath seedha Home screen par open hota hai. Yahan aapko First Board Paper countdown, 5:00 AM automatic streak aur Live Rank sab ek nazar me milta hai.',
    spokenScriptEnglish:
      'GOALBEAM opens straight to your Home workspace with a stage-by-stage logo entrance and zero login wall. Track your first-paper countdown, 5:00 AM streak rollover, and Live Rank instantly.',
    interactionIndex: 0,
  },
  {
    id: 'tab_chapters',
    title: '02. Priority Zones & 54 Subjects',
    shortTitle: 'Priority Zones',
    timestamp: '00:18',
    durationSeconds: 20,
    icon: '📚',
    headline: 'Red / Yellow / Green Weightage Zones & Reference Books',
    stepCallouts: [
      'Red (High Weightage) · Yellow · Green Zones',
      'RD Sharma, RS Aggarwal, Lakhmir & All-in-One',
      '54 CBSE Subjects + Batch Catch-Up',
    ],
    spokenScriptHinglish:
      'Chapters Mastery me LAST 90 blueprint ke hisaab se Red, Yellow aur Green Priority Zones diye gaye hain taaki aap high-weightage aur hard chapters pehle complete karein, saath me clean Reference Books aur 54 CBSE subjects ke saath.',
    spokenScriptEnglish:
      'Chapters Mastery highlights Maths, Science, and SST in Red, Yellow, and Green Priority Zones alongside 54 official CBSE subjects, clean Reference Books (RD Sharma, RS Aggarwal, Lakhmir Singh, All-in-One), personal notes, and Batch Catch-Up.',
    interactionIndex: 1,
  },
  {
    id: 'tab_resources',
    title: '03. Resources Vault & Dual Mirrors',
    shortTitle: 'Dual Mirrors',
    timestamp: '00:38',
    durationSeconds: 20,
    icon: '📑',
    headline: 'Direct NCERT + ePathshala / DIKSHA Mirrors & SST Map Work',
    stepCallouts: [
      'Direct NCERT Paired With ePathshala & DIKSHA',
      'Class 10 SST Interactive Map Work Checklist',
      'Verified CBSE 2026-27 SQPs & PYQs',
    ],
    spokenScriptHinglish:
      'Resources Vault me har NCERT chapter ke saath ePathshala aur DIKSHA ke official backup mirror links diye hain, taaki ncert.nic.in slow hone par bhi aapka PDF kabhi na ruke! Saath me SST Map Work checklist aur Official Sample Papers bhi hain.',
    spokenScriptEnglish:
      'The Resources Vault pairs direct ncert.nic.in links with official ePathshala and DIKSHA backup mirrors so chapters never stall. It also includes Class 10 SST Map Work checklists, official Sample Papers, and PYQs.',
    interactionIndex: 2,
  },
  {
    id: 'tab_practice',
    title: '04. 10-MCQ Arena & Flashcards',
    shortTitle: '10-MCQ Arena',
    timestamp: '00:58',
    durationSeconds: 18,
    icon: '🎯',
    headline: 'Chapter-Wise 10-MCQ Sprints & Active-Recall Flashcards',
    stepCallouts: [
      'CBSE Competency & Assertion-Reason MCQs',
      'Instant Explanations Per Question',
      'Formula & Date Flip Flashcards',
    ],
    spokenScriptHinglish:
      'Practice Arena me kisi bhi chapter ke liye 10 CBSE Competency aur Assertion-Reason MCQs turant solve karein, har answer ke step explanation aur formula flashcards ke saath.',
    spokenScriptEnglish:
      'Launch 10-question CBSE competency and Assertion-Reason MCQ sprints for any chapter with instant explanations and active-recall formula flashcards.',
    interactionIndex: 3,
  },
  {
    id: 'tab_aura_ai',
    title: '05. Goalbeam AI Study Studio',
    shortTitle: 'AI Studio',
    timestamp: '01:16',
    durationSeconds: 18,
    icon: '⚡',
    headline: 'Goalbeam AI Studio: Step-by-Step Doubts, Visuals & Search',
    stepCallouts: [
      'CBSE 3-Mark & 5-Mark Board Answers',
      'Concept Visuals & Live Search Grounding',
      'Focus Audio & Doubt Resolution',
    ],
    spokenScriptHinglish:
      'Goalbeam AI Studio aapko CBSE marking scheme style me board doubts solve karne, concept visuals samajhne aur verified web answers nikaalne me turant madad karta hai.',
    spokenScriptEnglish:
      'Goalbeam AI Studio helps you solve Science, Maths, and SST board doubts in CBSE marking-scheme structure with concept visuals and live Search grounding.',
    interactionIndex: 3,
  },
  {
    id: 'tab_focus_planner',
    title: '06. Lazy 3D Focus Garden & Planner',
    shortTitle: '3D Focus Garden',
    timestamp: '01:34',
    durationSeconds: 18,
    icon: '🌲',
    headline: 'Lazy-Loaded 3D Focus Garden & Exam Date-Sheet Planner',
    stepCallouts: [
      'On-Demand Three.js (Fast on Budget Phones)',
      'Pomodoro Tree Growth + Distraction Shield',
      'Exam Date-Sheet & Daily Slots',
    ],
    spokenScriptHinglish:
      '3D Focus Garden me Three.js ab sirf tab load hota hai jab aap garden open karte hain, isliye mobile phones par app super fast rehti hai. Focus timer aur exam date-sheet planner dono yahan milte hain.',
    spokenScriptEnglish:
      'Our upgraded 3D Focus Garden lazy-loads Three.js strictly on interaction so mobile phones stay fast, pairing a Pomodoro 3D forest with your exam date-sheet planner.',
    interactionIndex: 4,
  },
  {
    id: 'tab_mastery_insights',
    title: '07. 95+ Mastery Hub, Insights & Cross-Device Sync',
    shortTitle: '95+ Mastery & Sync',
    timestamp: '01:52',
    durationSeconds: 18,
    icon: '🎯',
    headline: '95+ Board Mastery Hub, Multi-Line Analytics & Cloud Account Sync',
    stepCallouts: [
      '80-Mark Mock Simulator & Score Tracker',
      'Insights Improvement Topics & Analytics',
      'Google Account Live Cross-Device Sync',
    ],
    spokenScriptHinglish:
      '95+ Board Mastery Hub aapko 80-mark Mock Paper simulator aur Score Tracker deta hai, Insights har subject ke exact improvement topics dikhata hai, aur Google account se aap kisi bhi device par apna syllabus automatically live sync kar sakte hain!',
    spokenScriptEnglish:
      'Track your 80-mark mock scores in the 95+ Mastery Hub, check subject-wise improvement topics inside Insights, and sync your entire syllabus across devices anytime.',
    interactionIndex: 4,
  },
  {
    id: 'tab_why_best',
    title: '08. Clean Settings & Why Only GOALBEAM Is Best',
    shortTitle: 'Why Only GOALBEAM',
    timestamp: '02:10',
    durationSeconds: 22,
    icon: '⭐',
    headline: 'Separated Settings & Why ONLY GOALBEAM Is Best For Class 10',
    stepCallouts: [
      'Zero Nested Dropdowns · 25 Languages · 5 Themes',
      '100% Free · Optional Cloud Sync · Dual PDF Mirrors',
      'Why Only GOALBEAM Beats Every Other App',
    ],
    spokenScriptHinglish:
      'Settings me ab har option alag aur clean hai — 25 textbook languages, fonts aur 5 themes. Aur isiliye sirf GOALBEAM best hai kyunki bina fees ke yeh akela app Priority Zones, Dual NCERT Mirrors, 54 subjects, 10-MCQ sprints, AI tools, 3D garden aur cross-device sync sab ek saath deta hai!',
    spokenScriptEnglish:
      'All Profile settings are cleanly separated across 25 languages, fonts, and 5 themes with zero nested menus. GOALBEAM stands #1 by combining Priority Zones, NCERT+ePathshala/DIKSHA mirrors, 54 CBSE subjects, quizzes, AI tools, fast 3D Focus Garden, and cross-device sync completely free.',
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
        replyHinglish: 'Bilkul! Bina kisi lamba signup ke aap ek second me chapters track kar sakte hain, aur jab chahein Google se auto-sync bhi kar sakte hain.',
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
        replyHinglish: 'Toppers choice! LAST 90 blueprint ke Red chapters sabse zyada board marks cover karte hain.',
        replyEnglish: 'Toppers pick! LAST 90 Red Zone chapters carry the highest exam weightage.',
      },
      {
        label: 'Yellow Zone (Medium Priority)',
        replyHinglish: 'Balanced approach! Yellow chapters steady marks aur core concepts strong karte hain.',
        replyEnglish: 'Balanced approach! Yellow chapters lock in reliable mid-weightage marks.',
      },
      {
        label: 'Green Zone (Quick Scoring)',
        replyHinglish: 'Fast confidence boost! Green chapters kam time me aasaani se poora ho jaate hain.',
        replyEnglish: 'Quick momentum! Green chapters score fast and build early confidence.',
      },
    ],
  },
  {
    id: 'qa_3_mirrors',
    stepNumber: 3,
    linkedChapterIndex: 2,
    questionHinglish: 'Q3: Resources Vault me aapko sabse bada upgrade kaunsa laga?',
    questionEnglish: 'Q3: Which upgrade in the Resources Vault helps you most?',
    options: [
      {
        label: 'NCERT + ePathshala / DIKSHA Mirrors',
        replyHinglish: 'Sahi kaha! Dual official mirrors ensure karte hain ki NCERT PDFs kabhi na atkein.',
        replyEnglish: 'Spot on! Dual official mirrors guarantee PDFs open even if ncert.nic.in slows down.',
      },
      {
        label: 'SST Interactive Map Work',
        replyHinglish: '5 guaranteed marks! History aur Geography ke saare board maps ek checklist me hain.',
        replyEnglish: 'Guaranteed marks! Every History and Geography board map item stays organized.',
      },
      {
        label: 'Official 2026-27 SQPs & PYQs',
        replyHinglish: 'Exam-ready Vault! Direct official papers aur marking schemes bilkul free milti hain.',
        replyEnglish: 'Exam-ready! Direct CBSE sample papers and marking schemes with zero spam.',
      },
    ],
  },
  {
    id: 'qa_4_practice_ai',
    stepNumber: 4,
    linkedChapterIndex: 3,
    questionHinglish: 'Q4: Revision ke liye aap kaunsa interactive tool choose karoge?',
    questionEnglish: 'Q4: Which interactive tool will you use right after finishing a chapter?',
    options: [
      {
        label: '10-MCQ Practice Sprint',
        replyHinglish: 'Perfect! Har MCQ me instant CBSE explanation aapki accuracy check karta hai.',
        replyEnglish: 'Perfect! Instant explanations after every question sharpen board accuracy.',
      },
      {
        label: 'Formula Flashcards Deck',
        replyHinglish: 'Super fast recall! Science equations, Maths formulas aur SST dates minutes me yaad hoti hain.',
        replyEnglish: 'Rapid recall! Flip cards lock in formulas and dates in minutes.',
      },
      {
        label: 'Goalbeam AI Doubt Studio',
        replyHinglish: '24x7 tutor! Step-by-step NCERT solutions aur concept visuals turant mil jaate hain.',
        replyEnglish: 'Always-on clarity! Get structured 3-mark & 5-mark answers anytime.',
      },
    ],
  },
  {
    id: 'qa_5_focus_ranks',
    stepNumber: 5,
    linkedChapterIndex: 5,
    questionHinglish: 'Q5: Focus aur motivation banaye rakhne ke liye aap kya use karoge?',
    questionEnglish: 'Q5: How will you keep focus and motivation high during board prep?',
    options: [
      {
        label: 'Lazy 3D Focus Garden',
        replyHinglish: 'Distraction-free! Mobile par ultra-fast load hota hai aur har session me aapka 3D tree ugta hai.',
        replyEnglish: 'Zero lag on mobile! Grow your 3D study tree during distraction-shielded Pomodoro blocks.',
      },
      {
        label: 'Exam Date-Sheet Planner',
        replyHinglish: 'Stress-free schedule! Subject dates daalte hi daily chapter pace auto-calculate hota hai.',
        replyEnglish: 'Clear pacing! Automatic daily milestones aligned straight to your board date-sheet.',
      },
      {
        label: '95+ Mastery Hub & Sync',
        replyHinglish: 'Smart revision! Insights improvement topics, 80-mark mocks aur cross-device sync aapke har mark ko safe rakhte hain.',
        replyEnglish: 'Smart mastery! Insights improvement topics, 80-mark mocks, and cross-device sync keep every mark safe.',
      },
    ],
  },
  {
    id: 'qa_6_why_best',
    stepNumber: 6,
    linkedChapterIndex: 7,
    questionHinglish: 'Q6: Aapke hisaab se ONLY GOALBEAM sabse best kyun hai?',
    questionEnglish: 'Q6: Why does GOALBEAM stand above every other Class 10 study app?',
    options: [
      {
        label: 'All-in-One CBSE Study OS',
        replyHinglish: 'Bilkul! 54 subjects, Priority Zones, Dual Mirrors, Quizzes, AI aur 3D Focus sab ek hi jagah!',
        replyEnglish: 'Complete ecosystem! 54 subjects, zones, dual mirrors, AI, and 3D Focus unified in one app.',
      },
      {
        label: 'Zero Login & Zero Paywall',
        replyHinglish: '100% student-first! Koi paywall ya forced account nahi — poora board toolkit hamesha free.',
        replyEnglish: '100% student-first! Every single board feature stays free with zero login walls.',
      },
      {
        label: 'Clean Settings & Offline Ready',
        replyHinglish: 'Seamless experience! Separated settings, 25 languages, 5 themes aur offline PWA hamesha ready.',
        replyEnglish: 'Built for India! Clean separated settings, 25 textbook mediums, 5 themes, and offline PWA.',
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

  const cancelSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string, forceSpeak = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isMutedRef.current && !forceSpeak) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().includes('hi-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0];
    if (preferredVoice) utter.voice = preferredVoice;
    utter.lang = preferredVoice?.lang || 'en-IN';
    utter.rate = Math.max(0.85, Math.min(1.35, playbackRateRef.current));
    utter.pitch = 1.03;
    window.speechSynthesis.speak(utter);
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

              {/* SCENE 1: PRIORITY ZONES + REF BOOKS */}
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
                      Clean Reference Books: RD Sharma · RS Aggarwal · Lakhmir Singh · All-in-One
                    </span>
                    <span className="text-[11px] text-cyan-300 font-bold shrink-0">54 CBSE Subjects + Notes</span>
                  </div>
                </div>
              )}

              {/* SCENE 2: DUAL NCERT MIRRORS + SST MAP WORK */}
              {currentChapterIndex === 2 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Direct NCERT + Official Backup Mirrors (Zero Stalls)</span>
                      <span className="text-[11px] text-emerald-400 font-bold">Fast PDFs ✓</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                      <div className="py-1.5 rounded bg-cyan-500/20 text-cyan-300">ncert.nic.in</div>
                      <div className="py-1.5 rounded bg-emerald-500/20 text-emerald-300">ePathshala Mirror</div>
                      <div className="py-1.5 rounded bg-amber-500/20 text-amber-300">DIKSHA Mirror</div>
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
                        <span>Class 10 SST Map Work</span>
                      </span>
                      <span className="text-emerald-400 text-[11px] font-bold">5-Mark Shield</span>
                    </div>
                    <div
                      className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                        activeSubStep === 2 ? 'border-blue-400 ring-2 ring-blue-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="text-slate-200 font-semibold">Official CBSE 2026-27 SQPs &amp; PYQs</span>
                      <span className="text-cyan-300 text-[11px] font-bold">Verified ↗</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SCENE 3: 10-MCQ PRACTICE ARENA & FLASHCARDS */}
              {currentChapterIndex === 3 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-white">Quadratic Equations · 10-MCQ Competency Sprint</span>
                    <span className="font-mono text-cyan-300 font-bold">Q 4 / 10</span>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep === 1 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <p className="font-semibold text-white">If D = b² - 4ac &gt; 0, roots of the quadratic equation are:</p>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold">
                        ✓ Two Real &amp; Distinct Roots
                      </div>
                      <div className="p-2 rounded bg-slate-800 border border-slate-700 text-slate-400">
                        Equal Real Roots
                      </div>
                    </div>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl bg-slate-950/90 border flex items-center justify-between transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="text-amber-300 font-semibold">Instant Formulas &amp; Dates Flip Flashcards</span>
                    <span className="text-[11px] font-bold text-white">Active Recall ↻</span>
                  </div>
                </div>
              )}

              {/* SCENE 4: GOALBEAM AI STUDIO */}
              {currentChapterIndex === 4 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                      activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-cyan-300 block">MindDesk AI Tutor</span>
                    <p className="text-[11px] text-slate-300">Step-by-step CBSE 3-mark &amp; 5-mark answers for any doubt.</p>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                      activeSubStep === 1 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-amber-300 block">Diagrams &amp; Search</span>
                    <p className="text-[11px] text-slate-300">NCERT concept visuals paired with live verified Search citations.</p>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-emerald-300 block">Audio &amp; Motion</span>
                    <p className="text-[11px] text-slate-300">Concept flow walkthroughs + focus audio for distraction-free study.</p>
                  </div>
                </div>
              )}

              {/* SCENE 5: LAZY 3D FOCUS GARDEN & PLANNER */}
              {currentChapterIndex === 5 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-300">
                  <div
                    className={`p-3.5 rounded-xl bg-slate-950/90 border space-y-1.5 transition-all duration-300 ${
                      activeSubStep <= 1 ? 'border-emerald-400 ring-2 ring-emerald-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <TreeDeciduous className="w-4 h-4" />
                        <span>Lazy-Loaded 3D Focus Garden</span>
                      </span>
                      <span className="font-mono text-white font-bold">25:00</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Three.js code-split loads strictly when opened — zero lag on budget phones, with tab-switch distraction shield!
                    </p>
                  </div>
                  <div
                    className={`p-3.5 rounded-xl bg-slate-950/90 border space-y-1.5 transition-all duration-300 ${
                      activeSubStep === 2 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span>Exam Date-Sheet Planner</span>
                      </span>
                      <span className="text-[11px] text-amber-300 font-bold">Auto Pacing</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Add subject exam dates to auto-calculate daily chapter pace and morning/evening blocks.
                    </p>
                  </div>
                </div>
              )}

              {/* SCENE 6: 95+ MASTERY HUB + ANALYTICS + SYNC */}
              {currentChapterIndex === 6 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div
                    className={`p-3 rounded-xl bg-slate-950/90 border space-y-2 transition-all duration-300 ${
                      activeSubStep <= 1 ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>95+ Board Mastery &amp; Cross-Device Sync</span>
                      </span>
                      <span className="text-[11px] text-emerald-400 font-bold">Auto Saved ✓</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono">
                      <div className="p-1.5 rounded bg-slate-900 text-white">Overall %</div>
                      <div className="p-1.5 rounded bg-slate-900 text-cyan-300">80M Mocks</div>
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

              {/* SCENE 7: SEPARATED SETTINGS & WHY ONLY GOALBEAM IS BEST */}
              {currentChapterIndex === 7 && (
                <div className="space-y-2.5 animate-in fade-in duration-300">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div
                      className={`p-3 rounded-xl bg-slate-950/90 border space-y-1 transition-all duration-300 ${
                        activeSubStep === 0 ? 'border-cyan-400 ring-2 ring-cyan-400/35' : 'border-slate-800'
                      }`}
                    >
                      <span className="font-bold text-white block">Separated Settings (No Nested Menus)</span>
                      <span className="text-[11px] text-cyan-300 block">
                        25 Languages · Typography · 5 Signature Themes (Dusk to Prism)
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
                        54 CBSE Subjects + Priority Zones + Dual Mirrors + 10-MCQ + 3D Focus + Real Ranks — 100% Free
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
                { label: 'Practice', icon: Target, activeOn: [3] },
                { label: 'AI Studio', icon: Sparkles, activeOn: [4] },
                { label: 'Focus', icon: TreeDeciduous, activeOn: [5] },
                { label: 'Ranks', icon: Trophy, activeOn: [6] },
                { label: 'Settings', icon: User, activeOn: [7] },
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
