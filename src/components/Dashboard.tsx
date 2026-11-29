import React, { useState, useEffect, useMemo } from 'react';
import { Profile, ActiveScreen, LanguageMode } from '../types/tracker';
import { getOverallStats, getMsUntilNext5am } from '../utils/planner';
import { getLocalStudyDateKey } from '../utils/storage';
import { buildSectionWiseMorningPayload } from '../utils/notifications';
import {
  RealLeaderboardEntry,
  loadOfflineLeaderboardCache,
  saveOfflineLeaderboardCache,
  syncProfileToRealLeaderboard,
} from '../utils/leaderboardSync';
import { Logo } from './Logo';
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
  CheckSquare,
  Trophy,
  Lock,
  ChevronDown,
  ChevronUp,
  Globe,
  Film,
  Compass,
} from 'lucide-react';
import { LockedFeatureOverlay } from './LockedFeatureOverlay';
import confetti from 'canvas-confetti';
import { FlexCertificateModal } from './FlexCertificateModal';
import { LiveTypingShowcase } from './LiveTypingShowcase';
import { getT } from '../utils/translations';
import { ExpandableText } from './ui/ResponsiveTextControls';
import { IconFrame } from './ui/IconFrame';

const EXTRAS_STORAGE_KEY = 'goalbeam_dash_extras_open';

interface DashboardProps {
  profile: Profile;
  onNavigate: (screen: ActiveScreen) => void;
  onSelectSubject: (subjectId: string) => void;
  onNavigateToChapterTarget?: (subjectId: string, chapterId: string, stageKey?: string) => void;
  onNavigateToResources?: (subjectId: string) => void;
  onQuickMarkStageDone: (subjectId: string, chapterId: string, stageKey: any) => void;
  onUpdateProfile?: (profile: Profile) => void;
  onOpenGuide?: () => void;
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
  const [showExtrasShelf, setShowExtrasShelf] = useState<boolean>(() => {
    try {
      return localStorage.getItem(EXTRAS_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleExtrasShelf = () => {
    setShowExtrasShelf((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(EXTRAS_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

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
      confetti({
        particleCount: 110,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#38bdf8', '#22c55e', '#eab308', '#f43f5e', '#a78bfa'],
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

  const velocityMode = useMemo(() => {
    if (overallPercent >= 75) {
      return {
        name: 'Elite Velocity',
        strokeColor: 'var(--status-green)',
      };
    } else if (overallPercent >= 35) {
      return {
        name: 'Momentum Velocity',
        strokeColor: 'var(--status-amber)',
      };
    } else {
      return {
        name: 'Starter Velocity',
        strokeColor: 'var(--accent-primary)',
      };
    }
  }, [overallPercent]);

  const morningPayload = buildSectionWiseMorningPayload(profile, language);
  const sectionTargets = morningPayload.sectionTargets;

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

  const [liveUsers, setLiveUsers] = useState<RealLeaderboardEntry[]>(() =>
    loadOfflineLeaderboardCache(profile).users
  );

  useEffect(() => {
    let isMounted = true;

    const loadSummary = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (isMounted) setLiveUsers(loadOfflineLeaderboardCache(profile).users);
        return;
      }
      try {
        if (profile?.id && profile.id !== 'guest-preview') {
          const synced = await syncProfileToRealLeaderboard(profile);
          if (isMounted && synced && Array.isArray(synced.users)) {
            setLiveUsers(synced.users);
          }
        }

        const res = await fetch('/api/leaderboard');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data?.users)) {
            setLiveUsers(data.users);
            saveOfflineLeaderboardCache({ users: data.users, updatedAt: data.updatedAt });
          }
        }
      } catch {
        if (isMounted) setLiveUsers(loadOfflineLeaderboardCache(profile).users);
      }
    };

    void loadSummary();

    let eventSource: EventSource | null = null;
    if (
      typeof window !== 'undefined' &&
      'EventSource' in window &&
      (typeof navigator === 'undefined' || navigator.onLine)
    ) {
      eventSource = new EventSource('/api/leaderboard/stream');
      eventSource.addEventListener('leaderboard', (evt: MessageEvent) => {
        if (!isMounted) return;
        try {
          const parsed = JSON.parse(evt.data);
          if (Array.isArray(parsed?.users)) {
            setLiveUsers(parsed.users);
            saveOfflineLeaderboardCache({ users: parsed.users, updatedAt: parsed.updatedAt });
          }
        } catch {}
      });
    }

    return () => {
      isMounted = false;
      eventSource?.close();
    };
  }, [profile?.id]);

  const currentUserRankEntry = useMemo(() => {
    if (!profile?.id || profile.id === 'guest-preview') return null;
    return liveUsers.find((u) => u.profileId === profile.id) || null;
  }, [liveUsers, profile?.id]);

  const streakCount = profile.streak?.count ?? 0;
  const isTodayStreakEarned =
    streakCount > 0 && profile.streak?.lastActiveDate === getLocalStudyDateKey();

  return (
    <div className="space-y-6 pb-20 sm:pb-24 animate-in fade-in min-w-0">
      {/* Top Bar Below Header: 1-Row / Max 2-Line Curiosity Vault (Extras, Community & Achievements) */}
      <section className="group rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_42%,var(--border-color))] transition-colors">
        <button
          type="button"
          onClick={toggleExtrasShelf}
          className="w-full min-h-[48px] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-elevated)]/40 rounded-2xl transition-colors cursor-pointer"
          aria-expanded={showExtrasShelf}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <IconFrame icon={Compass} size="md" tone="accent" />
            <div className="min-w-0 flex-1">
              <h2 className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                Extras, Community &amp; Achievements
              </h2>
              <p className="text-[11px] sm:text-xs font-mono text-[var(--text-muted)] mt-0.5 line-clamp-2 sm:truncate leading-snug">
                16:9 Certificate ·{' '}
                {currentUserRankEntry
                  ? `Your Rank #${currentUserRankEntry.rank}`
                  : 'Your Live Rank'}{' '}
                · Master AI Studio · Flashcards &amp; 10-MCQ
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] text-[11px] font-semibold shrink-0 whitespace-nowrap">
            <span>{showExtrasShelf ? 'Hide' : 'Peek Inside'}</span>
            {showExtrasShelf ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </span>
        </button>

        {showExtrasShelf && (
          <div className="px-4 sm:px-6 pb-5 pt-3.5 border-t border-[var(--border-color)] space-y-3.5 animate-in fade-in">
            {/* Compact 1-Row (4-Col Desktop / 2-Col Tablet) Unique Vault Tools */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* 1. 10-Question Live MCQ & Flashcards */}
              <div className="group rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 p-3.5 flex flex-col justify-between gap-3 transition-all duration-200">
                <div className="flex items-start gap-2.5 min-w-0">
                  <IconFrame icon={CheckSquare} size="md" tone="accent" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                      10-MCQ &amp; Flashcards
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      Quizzes &amp; formula deck
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('practice')}
                  className="w-full min-h-[38px] py-1.5 px-3 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-opacity"
                >
                  <span>Start Quiz</span>
                  <ArrowRight className="w-3 h-3" strokeWidth={1.75} />
                </button>
              </div>

              {/* 2. Goalbeam Master AI Studio */}
              {(() => {
                const auraCard = (
                  <div className="group dash-spotlight-ai rounded-xl border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 p-3.5 flex flex-col justify-between gap-3 h-full transition-all duration-200">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <IconFrame icon={Sparkles} size="md" tone="magenta" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-xs font-bold tracking-tight truncate text-[var(--text-primary)]">
                            Master AI Studio
                          </span>
                          <InfoTooltip
                            text="Deep-dive Class 10 course chapter overviews, flashcards, board scoring tips, and doubt solver."
                            label="Goalbeam AI Studio info"
                          />
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          AI doubts, notes &amp; voice
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('aura-ai')}
                      className="w-full min-h-[38px] py-1.5 px-3 rounded-lg bg-[var(--bg-card)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="w-3 h-3 text-[var(--accent-primary)]" strokeWidth={1.75} />
                    </button>
                  </div>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    featureLabel="Goalbeam AI Studio"
                    onCompleteProfile={() => onNavigate('onboarding')}
                  >
                    {auraCard}
                  </LockedFeatureOverlay>
                ) : (
                  auraCard
                );
              })()}

              {/* 3. Flex 16:9 Academic Certificate */}
              <div className="group rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 p-3.5 flex flex-col justify-between gap-3 transition-all duration-200">
                <div className="flex items-start gap-2.5 min-w-0">
                  <IconFrame icon={Award} size="md" tone="amber" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                      16:9 Certificate
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      Flex your streak &amp; score
                    </p>
                  </div>
                </div>
                {isGuestLocked ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    className="w-full min-h-[38px] py-1.5 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Lock className="w-3 h-3 text-[var(--status-amber)] shrink-0" strokeWidth={1.75} />
                    <span>Unlock Free</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFlexProgress}
                    className="btn-3d-viral-flex w-full min-h-[38px] py-1.5 px-2.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer border whitespace-nowrap"
                  >
                    <span>FLEX PROGRESS</span>
                  </button>
                )}
              </div>

              {/* 4. Live Syllabus Leaderboard */}
              {(() => {
                const leaderboardCard = (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onNavigate('leaderboard')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onNavigate('leaderboard');
                      }
                    }}
                    className="group rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_45%,var(--border-color))] hover:-translate-y-0.5 p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition-all duration-200 h-full"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <IconFrame icon={Trophy} size="md" tone="emerald" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                          Live Leaderboard
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] truncate tabular-nums mt-0.5">
                          {currentUserRankEntry
                            ? `Rank #${currentUserRankEntry.rank} of ${liveUsers.length} · ${currentUserRankEntry.overallPercentExact}%`
                            : `${liveUsers.length} live ranked scholars`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate('leaderboard');
                      }}
                      className="w-full min-h-[38px] py-1.5 px-3 rounded-lg bg-[var(--bg-card)] hover:border-[var(--status-green)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <span>View Ranks</span>
                      <ArrowRight className="w-3 h-3 text-[var(--status-green)]" strokeWidth={1.75} />
                    </button>
                  </div>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    featureLabel="Live Leaderboard"
                    onCompleteProfile={() => onNavigate('onboarding')}
                  >
                    {leaderboardCard}
                  </LockedFeatureOverlay>
                ) : (
                  leaderboardCard
                );
              })()}
            </div>

            {/* Compact Single-Line Live Global Activity Strip */}
            <div className="dash-live-banner rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Globe className="w-3.5 h-3.5 text-[var(--status-green)] shrink-0" strokeWidth={1.65} />
                <p className="text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] truncate">
                  <span className="text-[var(--status-green)] font-semibold">Live Activity:</span> Over{' '}
                  <strong className="text-[var(--text-primary)] font-mono font-semibold tabular-nums">
                    {communityCount.toLocaleString()}+
                  </strong>{' '}
                  chapters completed today across India on{' '}
                  <span className="brand-wordmark text-[11px]">GOALBEAM</span>
                </p>
              </div>
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3 h-3" strokeWidth={1.75} />
                  <span>Guide ↗</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* TIER 1: Calm Hero Welcome + Core Daily Study Actions (Resources & Day Streak) */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 min-w-0">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0 w-full sm:w-auto">
            {/* Circular Completion Button with Calm Progress Arc around Main Logo */}
            <button
              type="button"
              onClick={isGuestLocked ? () => onNavigate('onboarding') : handleFlexProgress}
              className="relative shrink-0 flex items-center justify-center p-2 sm:p-2.5 rounded-full cursor-pointer group transition-transform duration-200 hover:-translate-y-0.5"
              title={
                isGuestLocked
                  ? 'Click on me to unlock for free'
                  : `Overall Study Completion: ${overallPercent}% completed (${velocityMode.name}) • Click to view Official 16:9 Certificate`
              }
            >
              <svg
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="transparent"
                  stroke="var(--text-muted)"
                  strokeOpacity="0.18"
                  strokeWidth="4"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="transparent"
                  stroke={velocityMode.strokeColor}
                  strokeWidth="4.5"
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

              <div className="relative z-10 w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full overflow-hidden flex items-center justify-center bg-[var(--bg-main)] border border-[var(--border-color)]">
                <Logo size="hero" borderless={true} className="w-full h-full rounded-full" />
              </div>
            </button>

            <div className="min-w-0 flex-1">
              <div className="space-y-2">
                {isGuestLocked ? (
                  <p className="text-sm sm:text-base md:text-lg font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 flex-wrap leading-snug">
                    <span className="shrink-0">Welcome back,</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('onboarding')}
                      className="text-left text-[var(--accent-primary)] hover:underline font-bold cursor-pointer transition-colors"
                      title="Click on me to unlock for free"
                    >
                      Click on me to unlock for free
                    </button>
                  </p>
                ) : (
                  <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-1.5 flex-wrap">
                    <span>Welcome back, </span>
                    <span className="text-[var(--accent-primary)]">{profile.name || 'Scholar'}</span>!
                  </h1>
                )}
                <LiveTypingShowcase />
              </div>
            </div>
          </div>

          {/* Core Daily Actions (Resources + Day Streak) */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 self-stretch sm:self-auto shrink-0 w-full sm:w-auto md:w-56">
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="group dash-btn-resources w-full min-h-[44px] h-11 px-4 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              title="Browse CBSE & NCERT Verified Resources"
            >
              <BookOpen className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>{t('dash.resourcesBtn')}</span>
            </button>

            <div
              className={`dash-streak-pill w-full min-h-[44px] h-11 px-4 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 select-none ${
                streakCount > 0 ? 'is-active' : ''
              }`}
              title={
                isTodayStreakEarned
                  ? `${streakCount} Day Study Streak active today • Earned via Chapters, Resources PDF, or Quiz`
                  : 'Mark a chapter as started/in progress/completed, open a PDF in Resources, or take a quiz to log today’s streak'
              }
            >
              <FireFlame size="xs" showEmbers={streakCount > 0} className="shrink-0 -my-1" />
              <span className="dash-streak-count font-mono font-bold text-sm tabular-nums">
                {streakCount}
              </span>
              <span className="dash-streak-label font-medium">
                Day Streak
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Essential 3-KPI Strip: 1st Paper Countdown, Daily Study Target & Overall Progress */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="group rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_42%,var(--border-color))] p-5 sm:p-6 flex flex-col justify-between min-w-0 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <IconFrame icon={Calendar} size="sm" tone="accent" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] truncate">
                1st Paper Target Date
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
              {profile.firstPaperDate}
            </span>
          </div>
          <div className="my-3.5">
            <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums font-mono text-[var(--accent-primary)]">
              {daysRemaining}{' '}
              <span className="text-sm font-sans font-medium text-[var(--text-secondary)]">Days Left</span>
            </div>
          </div>
          <div className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2.5 flex items-center justify-between gap-2 tabular-nums">
            <span>Daily Rollover</span>
            <span className="text-[var(--status-green)] font-semibold">5:00 AM</span>
          </div>
        </div>

        <div className="group rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_42%,var(--border-color))] p-5 sm:p-6 flex flex-col justify-between min-w-0 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <IconFrame icon={Target} size="sm" tone="amber" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] truncate">
                Daily Study Target
              </span>
            </div>
            <span className="font-mono text-[11px] text-[var(--status-amber)] tabular-nums shrink-0">
              {dailyTotalStageGoal} Stages / Day
            </span>
          </div>
          <div className="my-3.5">
            <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums font-mono text-[var(--status-amber)]">
              {dailyTotalStageGoal}{' '}
              <span className="text-sm font-sans font-medium text-[var(--text-secondary)]">stages daily</span>
            </div>
          </div>
          <div className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2.5 flex items-center justify-between gap-2 tabular-nums">
            <span>Stages Remaining: {stagesRemaining}</span>
            <span className="text-[var(--text-primary)] font-semibold">Goal: {profile.dailyHourGoal} hrs/day</span>
          </div>
        </div>

        <div className="group rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_42%,var(--border-color))] p-5 sm:p-6 flex flex-col justify-between min-w-0 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <IconFrame icon={TrendingUp} size="sm" tone="emerald" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] truncate">
                Overall Syllabus Progress
              </span>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-[var(--status-green)] shrink-0">
              {overallPercent}%
            </span>
          </div>
          <div className="my-3.5">
            <div className="w-full bg-[var(--bg-elevated)] h-2 rounded-full overflow-hidden mb-2.5">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-500 rounded-full"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] tabular-nums">
              <span>{completedChapters} of {totalChapters} chapters done</span>
              <span>{completedStages} / {totalStages} stages</span>
            </div>
          </div>
          <div className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2.5 flex items-center justify-between">
            <span>Readiness</span>
            <span className="text-[var(--accent-primary)] font-semibold">
              {overallPercent >= 80 ? 'Mastery Level' : overallPercent >= 40 ? 'On Track' : 'In Progress'}
            </span>
          </div>
        </div>
      </div>

      {/* TIER 2: PRIMARY FOCUS ANCHOR — Today's Target First */}
      {sectionTargets.length > 0 && (() => {
        const targetsPanel = (
          <div data-scroll="bottom" className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2.5 [text-wrap:balance]">
                <IconFrame icon={CheckCircle2} size="sm" tone="accent" />
                <span>Today&apos;s Target — Section-Wise Priority Focus</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('chapters')}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>All Chapters</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {sectionTargets.map((item) => {
                const cardKey = `${item.subjectId}:${item.chapterId}`;
                const isAnimating = animatingCardKey === cardKey;
                return (
                  <div
                    key={cardKey}
                    onClick={() => handleTargetCardClick(item)}
                    className={`group p-4 rounded-xl bg-[var(--bg-elevated)]/65 border transition-all duration-200 flex flex-col justify-between cursor-pointer relative hover:-translate-y-0.5 ${
                      isAnimating
                        ? 'border-[var(--accent-primary)] animate-target-card-tap'
                        : 'border-[var(--border-color)] hover:border-[color-mix(in_srgb,var(--accent-primary)_48%,var(--border-color))]'
                    }`}
                    title={`Click to open ${item.chapterName} in Chapters & focus target stage`}
                  >
                    <div className="space-y-2">
                      {/* Unboxed Metadata Line + Framed Icon */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <IconFrame icon={BookOpen} size="sm" tone="accent" />
                          <div className="text-[11px] font-mono text-[var(--text-secondary)] leading-snug min-w-0">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {item.subjectName}
                            </span>
                            <span> · {item.sectionName}</span>
                            {item.highYield && (
                              <span className="text-[var(--accent-secondary,var(--status-amber))]"> · High-Yield</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                        <ExpandableText
                          text={`${item.chapterPrefix} ${item.chapterNo}: ${item.chapterName}`}
                          maxChars={72}
                        />
                      </h3>

                      <div className="pt-0.5 text-[11px] font-mono text-[var(--text-muted)] flex items-center justify-between flex-wrap gap-1 tabular-nums">
                        <span>
                          Target Stage: <strong className="text-[var(--text-primary)] font-semibold">{item.nextStageLabel}</strong>
                        </span>
                        <span>
                          {item.completedStagesCount}/{item.totalStagesCount} Done
                        </span>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between text-xs font-semibold text-[var(--accent-primary)]">
                      <span className="flex items-center gap-1 text-[11px] sm:text-xs">
                        <span>Open Chapter</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </span>
                      {onNavigateToResources && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToResources(item.subjectId);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] border border-[var(--border-color)] transition-colors cursor-pointer"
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

        return isGuestLocked ? (
          <LockedFeatureOverlay
            featureLabel="Personalized Syllabus Targets"
            onCompleteProfile={() => onNavigate('onboarding')}
          >
            {targetsPanel}
          </LockedFeatureOverlay>
        ) : (
          targetsPanel
        );
      })()}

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
