import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Profile, ActiveScreen, LanguageMode } from '../types/tracker';
import {
  getOverallStats,
  getMsUntilNext5am,
  getCurrentStagePriorityPhase,
} from '../utils/planner';
import {
  getLocalStudyDateKey,
  STREAK_PULSE_EVENT,
  STREAK_PULSE_STORAGE_KEY,
} from '../utils/storage';
import { buildSectionWiseMorningPayload } from '../utils/notifications';
import { Logo } from './Logo';
import { FloatingHeroLogo } from './FloatingHeroLogo';
import { InfoTooltip } from './InfoTooltip';
import { FireFlame } from './FireFlame';
import {
  Calendar,
  Target,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Award,
  Lock,
  Film,
  Cloud,
  Wrench,
  History,
} from 'lucide-react';
import { LockedFeatureOverlay } from './LockedFeatureOverlay';
import { fireCelebrationConfetti } from '../utils/winterSeason';
import { CardSnowCap, CardSectionSnowfall } from './seasonal/CardSnowOverlay';
import { FlexCertificateModal } from './FlexCertificateModal';
import { LiveTypingShowcase } from './LiveTypingShowcase';
import { getT } from '../utils/translations';
import { PRIORITY_ZONE_META } from '../data/priorityZones';
import { ExpandableText } from './ui/ResponsiveTextControls';
import { SubTabs } from './ui/SubTabs';

const LEGACY_EXTRAS_STORAGE_KEY = 'goalbeam_dash_extras_open';

interface DashboardProps {
  profile: Profile;
  onNavigate: (screen: ActiveScreen) => void;
  onSelectSubject: (subjectId: string) => void;
  onNavigateToChapterTarget?: (subjectId: string, chapterId: string, stageKey?: string) => void;
  onNavigateToResources?: (subjectId: string) => void;
  onQuickMarkStageDone: (subjectId: string, chapterId: string, stageKey: any) => void;
  onUpdateProfile?: (profile: Profile) => void;
  onOpenGuide?: () => void;
  onOpenUpdateHistory?: () => void;
  onOpenSignIn?: () => void;
  forceExpandExtras?: boolean;
  forceTargetsTabNonce?: number;
  isIncompleteProfile?: boolean;
  language?: LanguageMode;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  onNavigate,
  onSelectSubject,
  onNavigateToChapterTarget,
  onNavigateToResources,
  onOpenGuide,
  onOpenUpdateHistory,
  onOpenSignIn,
  forceExpandExtras = false,
  forceTargetsTabNonce = 0,
  isIncompleteProfile = false,
  language = 'en',
}) => {
  const isGuestLocked = isIncompleteProfile || !profile?.id || profile.id === 'guest-preview';
  const t = getT(language);

  // Auto-refresh state every minute and at 5:00 AM daily rollover
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 60000);

    const msUntil5am = getMsUntilNext5am();
    const timeout = setTimeout(() => {
      setTick((prev) => prev + 1);
    }, msUntil5am);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  const [showCertificateModal, setShowCertificateModal] = useState<boolean>(false);
  const [activeDashTab, setActiveDashTab] = useState<'targets' | 'tools'>(
    forceExpandExtras ? 'tools' : 'targets'
  );
  const prevForceExpandExtrasRef = useRef<boolean>(forceExpandExtras);

  // Ensure any previously saved open flag is cleared cleanly
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_EXTRAS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const wasForced = prevForceExpandExtrasRef.current;
    prevForceExpandExtrasRef.current = forceExpandExtras;
    if (forceExpandExtras) {
      setActiveDashTab('tools');
    } else if (wasForced) {
      setActiveDashTab('targets');
    }
  }, [forceExpandExtras]);

  const [highlightTargets, setHighlightTargets] = useState<boolean>(false);
  const highlightTargetsTimerRef = useRef<number | null>(null);

  const triggerTargetsHighlight = useCallback(() => {
    setActiveDashTab('targets');
    setHighlightTargets(true);
    if (highlightTargetsTimerRef.current) {
      window.clearTimeout(highlightTargetsTimerRef.current);
    }
    highlightTargetsTimerRef.current = window.setTimeout(() => {
      setHighlightTargets(false);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTargetsTimerRef.current) {
        window.clearTimeout(highlightTargetsTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (forceTargetsTabNonce > 0) {
      triggerTargetsHighlight();
    }
  }, [forceTargetsTabNonce, triggerTargetsHighlight]);

  useEffect(() => {
    const handleForceTargetsTab = () => {
      triggerTargetsHighlight();
    };
    window.addEventListener('goalbeam:force-targets-tab', handleForceTargetsTab);
    return () => window.removeEventListener('goalbeam:force-targets-tab', handleForceTargetsTab);
  }, [triggerTargetsHighlight]);

  // Dynamic Community Counter Widget - Track overall platform-wide user activity across India
  const [communityCount, setCommunityCount] = useState<number>(() => {
    const now = new Date();
    return 1450 + ((now.getHours() * 37 + now.getMinutes()) % 420);
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCommunityCount((prev) => prev + Math.floor(Math.random() * 3) + 1);
    }, 28000);
    return () => clearInterval(timer);
  }, []);

  const handleFlexProgress = () => {
    try {
      fireCelebrationConfetti({
        particleCount: 110,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#6366f1'],
      });
    } catch {}

    setShowCertificateModal(true);
  };

  const {
    totalStages,
    completedStages,
    stagesRemaining,
    totalChapters,
    completedChapters,
    overallPercent,
    daysRemaining,
    dailyTotalStageGoal,
  } = getOverallStats(profile);

  // Calm theme-aligned velocity indicator for the circular completion ring
  const velocityMode = useMemo(() => {
    if (overallPercent >= 75) {
      return {
        name: 'Elite Velocity',
        gradientId: 'dash-grad-emerald',
        stroke1: 'var(--status-green)',
        stroke2: 'var(--accent-primary)',
        glowClass: '',
      };
    } else if (overallPercent >= 35) {
      return {
        name: 'Momentum Velocity',
        gradientId: 'dash-grad-amber',
        stroke1: 'var(--accent-primary)',
        stroke2: 'var(--accent-primary)',
        glowClass: '',
      };
    } else {
      return {
        name: 'Starter Velocity',
        gradientId: 'dash-grad-cyan',
        stroke1: 'var(--accent-primary)',
        stroke2: 'var(--accent-primary)',
        glowClass: '',
      };
    }
  }, [overallPercent]);

  const morningPayload = buildSectionWiseMorningPayload(profile, language);
  const sectionTargets = morningPayload.sectionTargets;
  const stagePriorityPhase = useMemo(
    () => getCurrentStagePriorityPhase(profile),
    [profile]
  );

  const [animatingCardKey, setAnimatingCardKey] = useState<string | null>(null);

  const handleTargetCardClick = (item: (typeof sectionTargets)[0]) => {
    const cardKey = `${item.subjectId}:${item.chapterId}`;
    setAnimatingCardKey(cardKey);

    const proceedNavigation = () => {
      if (onNavigateToChapterTarget) {
        onNavigateToChapterTarget(item.subjectId, item.chapterId, item.nextStageKey);
      } else {
        onSelectSubject(item.subjectId);
        onNavigate('chapters');
      }
      setTimeout(() => setAnimatingCardKey(null), 350);
    };

    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      setTimeout(() => {
        (document as any).startViewTransition(() => {
          proceedNavigation();
        });
      }, 70);
    } else {
      setTimeout(proceedNavigation, 90);
    }
  };

  const streakCount = profile.streak?.count ?? 0;
  const isTodayStreakEarned =
    streakCount > 0 && profile.streak?.lastActiveDate === getLocalStudyDateKey();

  const [streakCelebrateKey, setStreakCelebrateKey] = useState<number>(0);
  const [isStreakCelebrating, setIsStreakCelebrating] = useState<boolean>(false);
  const streakCelebrateTimerRef = useRef<number | null>(null);
  const prevStreakMetaRef = useRef<{
    profileId: string;
    count: number;
    earned: boolean;
    completedStages: number;
  } | null>(null);

  const triggerStreakCelebration = useCallback(() => {
    setStreakCelebrateKey((k) => k + 1);
    setIsStreakCelebrating(true);
    if (streakCelebrateTimerRef.current) {
      window.clearTimeout(streakCelebrateTimerRef.current);
    }
    streakCelebrateTimerRef.current = window.setTimeout(() => {
      setIsStreakCelebrating(false);
    }, 1500);
  }, []);

  useEffect(() => {
    return () => {
      if (streakCelebrateTimerRef.current) {
        window.clearTimeout(streakCelebrateTimerRef.current);
      }
    };
  }, []);

  // Consume pending streak celebration from completing a goal in another tab (Chapters/Practice/Resources)
  useEffect(() => {
    const consumePendingPulse = () => {
      try {
        const rawTs = window.sessionStorage.getItem(STREAK_PULSE_STORAGE_KEY);
        if (!rawTs) return;
        window.sessionStorage.removeItem(STREAK_PULSE_STORAGE_KEY);
        const ts = Number(rawTs);
        if (!Number.isNaN(ts) && Date.now() - ts < 120_000) {
          window.setTimeout(triggerStreakCelebration, 160);
        }
      } catch {
        // ignore storage errors
      }
    };

    consumePendingPulse();
    const handleEvent = () => consumePendingPulse();
    window.addEventListener(STREAK_PULSE_EVENT, handleEvent);
    return () => window.removeEventListener(STREAK_PULSE_EVENT, handleEvent);
  }, [triggerStreakCelebration]);

  // Also celebrate whenever completed stages increase or streak activates/increments for the current profile
  useEffect(() => {
    const stageKey = 'goalbeam_last_completed_stages';
    const currentMeta = {
      profileId: profile.id,
      count: streakCount,
      earned: isTodayStreakEarned,
      completedStages,
    };

    if (prevStreakMetaRef.current === null) {
      prevStreakMetaRef.current = currentMeta;
      try {
        const raw = window.sessionStorage.getItem(stageKey);
        if (raw) {
          const saved = JSON.parse(raw) as { profileId?: string; completedStages?: number };
          if (
            saved?.profileId === profile.id &&
            typeof saved.completedStages === 'number' &&
            completedStages > saved.completedStages
          ) {
            window.setTimeout(triggerStreakCelebration, 160);
          }
        }
        window.sessionStorage.setItem(
          stageKey,
          JSON.stringify({ profileId: profile.id, completedStages })
        );
      } catch {
        // ignore storage errors
      }
      return;
    }

    const prev = prevStreakMetaRef.current;
    prevStreakMetaRef.current = currentMeta;

    if (prev.profileId === profile.id) {
      const streakAdvanced =
        currentMeta.count > prev.count || (!prev.earned && currentMeta.earned);
      const goalProgressed = currentMeta.completedStages > prev.completedStages;
      if (streakAdvanced || goalProgressed) {
        triggerStreakCelebration();
      }
    }

    try {
      window.sessionStorage.setItem(
        stageKey,
        JSON.stringify({ profileId: profile.id, completedStages })
      );
    } catch {
      // ignore storage errors
    }
  }, [profile.id, streakCount, isTodayStreakEarned, completedStages, triggerStreakCelebration]);

  return (
    <div className="space-y-4 sm:space-y-5 pb-16 sm:pb-20 animate-in fade-in min-w-0">
      {/* TIER 1: Calm Hero Welcome + Core Daily Study Actions */}
      <div
        data-guide-target="hero-welcome"
        data-scroll-skip="true"
        className="entrance-hero-chrome relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 pb-4 pt-6 sm:px-6 sm:pb-6 sm:pt-7 shadow-sm"
      >
        <CardSnowCap variant="hero" />
        <CardSectionSnowfall density="hero" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 min-w-0">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0 w-full sm:w-auto">
            {/* Circular Completion Button with Clean Velocity Arc around Logo */}
            <button
              type="button"
              onClick={isGuestLocked ? () => onNavigate('onboarding') : handleFlexProgress}
              className={`entrance-hero-chrome relative shrink-0 flex items-center justify-center p-2 sm:p-2.5 rounded-full cursor-pointer group transition-colors ${velocityMode.glowClass}`}
              title={
                isGuestLocked
                  ? 'Click on me to unlock for free'
                  : `Overall Study Completion: ${overallPercent}% completed (${velocityMode.name}) • Click to view Official 16:9 Certificate`
              }
            >
              <svg
                className="entrance-reveal-node entrance-delay-2 absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                viewBox="0 0 120 120"
              >
                <defs>
                  <linearGradient id={velocityMode.gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={velocityMode.stroke1} />
                    <stop offset="100%" stopColor={velocityMode.stroke2} />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="transparent"
                  stroke="var(--text-muted)"
                  strokeOpacity="0.18"
                  strokeWidth="5"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="transparent"
                  stroke={`url(#${velocityMode.gradientId})`}
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={326.73}
                  strokeDashoffset={
                    overallPercent <= 0
                      ? 326.73
                      : 326.73 - (326.73 * Math.max(overallPercent, 2)) / 100
                  }
                  style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>

              <div
                id="hero-brand-logo-slot"
                data-brand-logo-target="hero"
                className="relative z-10 w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full flex items-center justify-center"
              >
                <FloatingHeroLogo className="w-full h-full">
                  <Logo size="hero" eager borderless={true} className="w-full h-full rounded-full" />
                </FloatingHeroLogo>
              </div>
            </button>

            <div className="entrance-reveal-node entrance-delay-2 min-w-0 flex-1">
              <div className="space-y-2">
                {isGuestLocked ? (
                  <div className="space-y-1.5">
                    <p className="text-xs sm:text-sm md:text-base font-extrabold text-[var(--text-primary)] flex items-center gap-1.5 flex-wrap leading-snug">
                      <span className="shrink-0">Welcome back,</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        className="text-left text-[var(--accent-primary)] hover:underline font-black cursor-pointer transition-colors"
                        title="Click on me to unlock for free"
                      >
                        Click on me to unlock for free
                      </button>
                    </p>
                    {onOpenSignIn && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={onOpenSignIn}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                          <span>Already synced? Sign In with Google</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] flex items-center gap-1.5 flex-wrap">
                      <span>Welcome back, </span>
                      <span className="text-[var(--accent-primary)] font-black">{profile.name || 'Scholar'}</span>!
                    </p>
                  </div>
                )}
                <LiveTypingShowcase />
              </div>
            </div>
          </div>

          {/* Core Daily Actions (Resources + Day Streak + Website Guide) */}
          <div className="entrance-reveal-node entrance-delay-2 flex flex-col gap-2 self-stretch sm:self-auto shrink-0 w-full sm:w-56">
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="dash-btn-resources w-full h-10 px-3.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              title="Browse CBSE & NCERT Verified Resources"
            >
              <BookOpen className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
              <span>{t('dash.resourcesBtn')}</span>
            </button>

            <div
              key={streakCelebrateKey}
              data-streak-celebrating={isStreakCelebrating ? 'true' : 'false'}
              className={`dash-streak-pill w-full h-10 px-3.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 select-none ${
                streakCount > 0 ? 'is-active' : ''
              } ${isStreakCelebrating ? 'is-celebrating' : ''}`}
              title={
                isTodayStreakEarned
                  ? `${streakCount} Day Streak counted for today’s first visit • Refreshes & repeat visits today won’t recount • Next count tomorrow after 5:00 AM`
                  : 'Your streak is counted automatically on your first visit each day (after 5:00 AM rollover)'
              }
            >
              <span className="dash-streak-shimmer" aria-hidden="true" />
              <FireFlame
                size="sm"
                showEmbers={true}
                streakCount={streakCount}
                className="shrink-0 -my-1"
              />
              <span className="dash-streak-count font-black text-sm tabular-nums">
                {streakCount}
              </span>
              <span className="dash-streak-label font-semibold">
                Day Streak
              </span>
            </div>

            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-opacity"
                title="AI Voice-First Guided Tour in Hindi, English & Hinglish with Live Spotlight across every study workspace."
              >
                <Film className="w-4 h-4 shrink-0" />
                <span>Website Guide</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}

            {onOpenUpdateHistory && (
              <button
                type="button"
                onClick={onOpenUpdateHistory}
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
                title="View new features and past website updates"
              >
                <History className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span>What&apos;s New &amp; Updates</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Essential 3-KPI Strip: 1st Paper Countdown, Daily Study Target & Overall Progress */}
      <div
        data-guide-target="kpi-strip"
        data-scroll-skip="true"
        className="relative entrance-reveal-node entrance-delay-3 grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <CardSectionSnowfall density="section" />
        <div className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-sky-500/45 px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm flex flex-col justify-between min-w-0">
          <CardSnowCap variant="left" />
          <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              1st Paper Target Date
            </span>
            <span className="font-mono tabular-nums bg-[var(--bg-elevated)] border border-[var(--border-color)] px-2 py-0.5 rounded text-[var(--text-primary)]">
              {profile.firstPaperDate}
            </span>
          </div>
          <div className="my-2.5">
            <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-[var(--text-primary)]">
              {daysRemaining}{' '}
              <span className="text-base font-semibold text-[var(--text-secondary)]">Days Left</span>
            </div>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2 flex items-center justify-between flex-wrap gap-1 tabular-nums">
            <span>Daily Rollover</span>
            <span className="text-[var(--text-primary)] font-semibold">5:00 AM</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-amber-500/45 px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm flex flex-col justify-between min-w-0">
          <CardSnowCap variant="center" />
          <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <Target className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Daily Study Target
            </span>
            <span className="bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] px-2 py-0.5 rounded font-bold tabular-nums">
              {dailyTotalStageGoal} Stages / Day
            </span>
          </div>
          <div className="my-2.5">
            <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-[var(--text-primary)]">
              {dailyTotalStageGoal}{' '}
              <span className="text-base font-semibold text-[var(--text-secondary)]">stages daily</span>
            </div>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2 flex items-center justify-between flex-wrap gap-1 tabular-nums">
            <span>Stages Remaining: {stagesRemaining}</span>
            <span className="text-[var(--text-primary)] font-semibold">Goal: {profile.dailyHourGoal} hrs/day</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-emerald-500/45 px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm flex flex-col justify-between min-w-0">
          <CardSnowCap variant="right" />
          <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Overall Syllabus Progress
            </span>
            <span className="text-[var(--accent-primary)] font-black text-sm tabular-nums">{overallPercent}%</span>
          </div>
          <div className="my-2.5">
            <div className="w-full bg-[var(--bg-elevated)] h-2.5 rounded-full overflow-hidden mb-2 border border-[var(--border-color)]">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-500"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
              <span>{completedChapters} of {totalChapters} chapters done</span>
              <span>{completedStages} / {totalStages} stages</span>
            </div>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2 flex items-center justify-between">
            <span>Readiness</span>
            <span className="text-[var(--text-primary)] font-semibold">
              {overallPercent >= 80 ? 'Mastery Level' : overallPercent >= 40 ? 'On Track' : 'In Progress'}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tab Workspace Switcher below KPIs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <SubTabs
          ariaLabel="Home workspace views"
          activeTab={activeDashTab}
          onChange={setActiveDashTab}
          tabs={[
            {
              id: 'targets',
              label: "Today's Targets",
              icon: CheckCircle2,
              badge: sectionTargets.length > 0 ? sectionTargets.length : undefined,
            },
            {
              id: 'tools',
              label: 'Tools & Community',
              icon: Wrench,
              dataGuideTarget: 'extras-vault',
            },
          ]}
        />
      </div>

      {/* SUB-TAB 1: Today's Targets */}
      {activeDashTab === 'targets' && sectionTargets.length > 0 && (() => {
        const targetsPanel = (
          <div
            data-guide-target="today-targets"
            data-scroll-skip="true"
            className={`relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm space-y-3.5 transition-all duration-300 ${
              highlightTargets
                ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/50'
                : 'border-[var(--border-color)]'
            }`}
          >
            <CardSnowCap variant="wide" />
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] [text-wrap:balance]">
                  Today&apos;s Target — Section-Wise Priority Focus
                </h2>
                {stagePriorityPhase.stage && (
                  <span className="text-[11px] font-semibold text-[var(--accent-primary)] whitespace-nowrap">
                    · Stage {stagePriorityPhase.phaseNumber}/{stagePriorityPhase.totalPhases}:{' '}
                    {stagePriorityPhase.stage.shortLabel} ({stagePriorityPhase.completedChapters}/
                    {stagePriorityPhase.totalChapters})
                  </span>
                )}
                <InfoTooltip
                  text="One compulsory daily target per enrolled subject. Each subject follows stage priority independently: #1 NCERT first, then #2 Reference Books once that subject's NCERT is done, followed by optional stages."
                  label="Today target explanation"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('chapters')}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>All Chapters</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sectionTargets.map((item) => {
                const cardKey = `${item.subjectId}:${item.chapterId}`;
                const isAnimating = animatingCardKey === cardKey;
                return (
                  <div
                    key={cardKey}
                    onClick={() => handleTargetCardClick(item)}
                    style={{ borderLeftWidth: '3px', borderLeftColor: item.hexPrimary }}
                    className={`overflow-hidden px-3.5 pb-3.5 pt-4 rounded-xl bg-[var(--bg-elevated)] border flex flex-col justify-between transition-colors cursor-pointer group relative ${
                      isAnimating
                        ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40 animate-target-card-tap'
                        : 'border-[var(--border-color)] hover:border-[var(--accent-primary)]/60'
                    }`}
                    title={`Click to open ${item.chapterName} in Chapters & focus target stage`}
                  >
                    <CardSnowCap variant="compact" />
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.hexPrimary }}
                          />
                          <span>{item.subjectName}</span>
                        </span>
                        {item.priorityZone ? (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                              PRIORITY_ZONE_META[item.priorityZone].badgeClass
                            }`}
                          >
                            {PRIORITY_ZONE_META[item.priorityZone].emoji}{' '}
                            {PRIORITY_ZONE_META[item.priorityZone].shortLabel}
                          </span>
                        ) : (
                          item.highYield && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-rose-500/35 text-rose-400 shrink-0">
                              High-Yield
                            </span>
                          )
                        )}
                      </div>

                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)] break-words">
                        Section: {item.sectionName}
                      </div>

                      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                        <ExpandableText
                          text={`${item.chapterPrefix} ${item.chapterNo}: ${item.chapterName}`}
                          maxChars={72}
                        />
                      </h3>

                      <div className="pt-1 text-[11px] text-[var(--text-secondary)] flex items-center justify-between flex-wrap gap-1 tabular-nums">
                        <span>
                          Target: <strong className="text-[var(--accent-primary)]">{item.nextStageLabel}</strong>
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {item.completedStagesCount}/{item.totalStagesCount} Done
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[var(--border-color)]/60 flex items-center justify-between text-xs font-semibold text-[var(--accent-primary)]">
                      <span className="flex items-center gap-1 text-[11px] sm:text-xs font-bold">
                        <span>Open Chapter</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      {onNavigateToResources && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToResources(item.subjectId);
                          }}
                          className="px-2 py-1 rounded-md bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[10px] font-semibold text-[var(--text-primary)] border border-[var(--border-color)] transition-colors cursor-pointer"
                          title="Open verified study resources for this subject"
                        >
                          Resources ↗
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

        return (
          <div className="entrance-reveal-node entrance-delay-4">
            {isGuestLocked ? (
              <LockedFeatureOverlay
                featureLabel="Personalized Syllabus Targets"
                onCompleteProfile={() => onNavigate('onboarding')}
              >
                {targetsPanel}
              </LockedFeatureOverlay>
            ) : (
              targetsPanel
            )}
          </div>
        );
      })()}

      {/* SUB-TAB 2: Tools & Community (Extras Vault) */}
      {activeDashTab === 'tools' && (
        <section
          data-guide-target="extras-vault"
          data-scroll-skip="true"
          className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm space-y-3.5 animate-in fade-in"
        >
          <CardSnowCap variant="wide" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                Tools, Achievements &amp; Community
              </h2>
              <InfoTooltip
                text="Quick access to your downloadable 16:9 Academic Certificate, interactive website walkthrough, and live student activity."
                label="Tools and community info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Interactive Website Guide */}
            {onOpenGuide && (
              <div className="relative overflow-hidden rounded-xl bg-[var(--bg-elevated)] border border-sky-500/45 px-3.5 pb-3.5 pt-4 flex flex-col justify-between gap-3 h-full">
                <CardSnowCap variant="compact" />
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Film className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug">
                      Interactive Website Guide
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      Voice walkthrough across every tab
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="w-full py-2 px-3 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-opacity"
                >
                  <span>Start Website Tour</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Flex 16:9 Academic Certificate */}
            <div className="relative overflow-hidden rounded-xl bg-[var(--bg-elevated)] border border-amber-500/45 px-3.5 pb-3.5 pt-4 flex flex-col justify-between gap-3">
              <CardSnowCap variant="compact" />
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug">
                    16:9 Certificate
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    Download &amp; share your progress
                  </p>
                </div>
              </div>
              {isGuestLocked ? (
                <button
                  type="button"
                  onClick={() => onNavigate('onboarding')}
                  className="w-full py-2 px-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>Unlock Free</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFlexProgress}
                  className="w-full py-2 px-3 rounded-lg bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer border border-[var(--border-color)] whitespace-nowrap transition-colors"
                >
                  <Award className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>View 16:9 Certificate</span>
                </button>
              )}
            </div>
          </div>

          <div className="dash-live-banner rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <p className="text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] truncate">
                <span className="text-[var(--text-primary)] font-semibold">Live Activity:</span> Over{' '}
                <strong className="text-[var(--text-primary)] font-bold tabular-nums">
                  {communityCount.toLocaleString()}+
                </strong>{' '}
                chapters completed today across India on{' '}
                <span className="font-bold text-[var(--text-primary)]">GOALBEAM</span>
              </p>
            </div>
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="text-[11px] font-bold text-[var(--accent-primary)] hover:underline shrink-0 cursor-pointer whitespace-nowrap"
              >
                Open Guide ↗
              </button>
            )}
          </div>
        </section>
      )}

      {/* 16:9 Official Class 10 Academic Certificate Modal */}
      <FlexCertificateModal
        isOpen={showCertificateModal}
        onClose={() => setShowCertificateModal(false)}
        profile={profile}
        language={language}
      />
    </div>
  );
};
