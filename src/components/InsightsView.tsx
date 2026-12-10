import React, { useMemo, useState } from 'react';
import { PriorityZone, Profile, LanguageMode } from '../types/tracker';
import { getOverallStats, getDaysUntilFirstPaper } from '../utils/planner';
import { CLASS_10_SUBJECTS, STAGES_CONFIG } from '../data/chaptersData';
import {
  computeZoneSummary,
  getChapterPriorityZone,
  getPriorityZoneWeight,
  PRIORITY_ZONE_META,
  PRIORITY_ZONE_PDF_URL,
} from '../data/priorityZones';
import { getSuggestedTopicsForChapter } from '../data/chapterTopicsMap';
import { DEFAULT_SELECTED_SUBJECT_IDS, getLocalStudyDateKey } from '../utils/storage';
import {
  TrendingUp,
  Layers,
  Clock,
  CheckCircle2,
  LineChart as LineChartIcon,
  ExternalLink,
  Target,
  ChevronDown,
  ArrowRight,
  CalendarCheck,
  Sparkles,
} from 'lucide-react';
import { getLocalizedSubjectName } from '../utils/chapterTranslations';
import { InfoTooltip } from './InfoTooltip';
import { LockedFeatureOverlay } from './LockedFeatureOverlay';
import { SubTabs } from './ui/SubTabs';

interface InsightsViewProps {
  profile: Profile;
  onNavigateToSubject: (subjectId: string) => void;
  isIncompleteProfile?: boolean;
  onCompleteProfile?: () => void;
  language?: LanguageMode;
}

interface ImprovementTopicEntry {
  chapterId: string;
  chapterName: string;
  topicName: string;
  reasonLabel: string;
  urgencyRank: number;
}

interface SubjectImprovementGroup {
  subjectId: string;
  subjectName: string;
  color: string;
  percentComplete: number;
  statusNote: string;
  topics: ImprovementTopicEntry[];
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  profile,
  onNavigateToSubject,
  isIncompleteProfile = false,
  onCompleteProfile,
  language = 'en',
}) => {
  const isGuestLocked = isIncompleteProfile || !profile?.id || profile.id === 'guest-preview';
  const triggerCompleteProfile = () => {
    onCompleteProfile?.();
  };

  const stats = getOverallStats(profile);
  const daysLeft = getDaysUntilFirstPaper(profile.firstPaperDate);
  const zoneSummary = useMemo(() => computeZoneSummary(profile), [profile]);
  const [activeTab, setActiveTab] = useState<'overview' | 'pace' | 'topics'>('overview');
  const [selectedZone, setSelectedZone] = useState<'' | PriorityZone>('');
  const [highlightedSubject, setHighlightedSubject] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{
    subjectName: string;
    stageLabel: string;
    percent: number;
    doneCount: number;
    totalCount: number;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  const enrolledIds =
    Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0
      ? profile.selectedSubjectIds
      : DEFAULT_SELECTED_SUBJECT_IDS;

  const enrolledSubjects = useMemo(
    () => CLASS_10_SUBJECTS.filter((s) => enrolledIds.includes(s.id)),
    [enrolledIds]
  );

  // Compute "Done Today" metrics inside the active 5:00 AM study cycle
  const doneToday = useMemo(() => {
    const todayKey = getLocalStudyDateKey();
    let chaptersUpdatedToday = 0;
    let chaptersFinishedToday = 0;
    let stagesCompletedInTodayChapters = 0;
    const subjectsTouchedToday = new Set<string>();

    enrolledSubjects.forEach((sub) => {
      const allowed = profile?.examSyllabus?.[sub.id];
      const subProg = profile?.progress?.[sub.id] || {};
      sub.groups.forEach((g) => {
        g.chapters.forEach((ch) => {
          if (Array.isArray(allowed) && allowed.length > 0 && !allowed.includes(ch.id)) return;
          const cp = subProg[ch.id];
          if (!cp?.lastUpdated) return;
          const updatedKey = getLocalStudyDateKey(new Date(cp.lastUpdated));
          if (updatedKey === todayKey) {
            const doneCount = STAGES_CONFIG.filter((st) => cp.stages?.[st.key] === 'done').length;
            const inProgCount = STAGES_CONFIG.filter((st) => cp.stages?.[st.key] === 'in_progress').length;
            if (doneCount > 0 || inProgCount > 0 || cp.completed) {
              chaptersUpdatedToday++;
              subjectsTouchedToday.add(sub.id);
              stagesCompletedInTodayChapters += doneCount;
              if (cp.completed || doneCount === STAGES_CONFIG.length) {
                chaptersFinishedToday++;
              }
            }
          }
        });
      });
    });

    const quizzesToday = (profile.quizHistory || []).filter((q) => {
      if (!q.completedAt) return false;
      return getLocalStudyDateKey(new Date(q.completedAt)) === todayKey;
    }).length;

    const mocksToday = (profile.mockPaperAttempts || []).filter((m) => {
      if (!m.completedAt) return false;
      return getLocalStudyDateKey(new Date(m.completedAt)) === todayKey;
    }).length;

    const flashcardsToday = Object.values(profile.flashcardProgress || {}).filter(
      (fp) => fp?.lastReviewedDate === todayKey
    ).length;

    const timetableSlotsDoneToday = (profile.dailyTimetable || []).filter(
      (slot) => slot?.completedDate === todayKey
    ).length;

    const totalTodayUnits =
      stagesCompletedInTodayChapters +
      quizzesToday +
      mocksToday * 2 +
      timetableSlotsDoneToday +
      (flashcardsToday >= 5 ? 1 : 0);

    const recommendedDailyUnits = Math.max(2, Math.ceil(stats.dailyTotalStageGoal || 3));
    const todayProgressPct = Math.min(
      100,
      Math.round((totalTodayUnits / recommendedDailyUnits) * 100)
    );

    const isStreakActiveToday = profile?.streak?.lastActiveDate === todayKey;

    return {
      chaptersUpdatedToday,
      chaptersFinishedToday,
      stagesCompletedInTodayChapters,
      testsToday: quizzesToday + mocksToday,
      flashcardsToday,
      subjectsTouchedCount: subjectsTouchedToday.size,
      totalTodayUnits,
      recommendedDailyUnits,
      todayProgressPct,
      isStreakActiveToday,
    };
  }, [enrolledSubjects, profile, stats.dailyTotalStageGoal]);

  // Compute exact Improvement Subjects & Exact Topics to Improve per subject (for Right Panel)
  const improvementGroups = useMemo<SubjectImprovementGroup[]>(() => {
    const activeWeakBank = (profile.mistakeBank || []).filter((m) => m.status === 'active');
    const mockAttempts = profile.mockPaperAttempts || [];

    const groups: SubjectImprovementGroup[] = enrolledSubjects.map((sub) => {
      const pace = stats.paces.find((p) => p.subjectId === sub.id);
      const percentComplete = pace?.percentComplete ?? 0;
      const allowed = profile?.examSyllabus?.[sub.id];
      const subProg = profile?.progress?.[sub.id] || {};

      const collected: ImprovementTopicEntry[] = [];
      const seenTopicKey = new Set<string>();

      const pushTopic = (item: ImprovementTopicEntry) => {
        const key = `${item.chapterName.toLowerCase()}::${item.topicName.toLowerCase()}`;
        if (seenTopicKey.has(key)) return;
        seenTopicKey.add(key);
        collected.push(item);
      };

      // 1. Exact topics flagged from quizzes, tests, and drills
      for (const m of activeWeakBank) {
        if (m.subjectId !== sub.id) continue;
        const cleanTopic = (m.topicTag || m.chapterName || 'Core Concept').trim();
        pushTopic({
          chapterId: m.chapterId || '',
          chapterName: m.chapterName || sub.name,
          topicName: cleanTopic,
          reasonLabel: 'Low quiz accuracy — revise concept',
          urgencyRank: 100 + (m.missCount || 1) * 10,
        });
      }

      // 2. Weak chapters recorded from 80-mark Mock / SQP scores
      for (const att of mockAttempts) {
        if (att.subjectId !== sub.id) continue;
        for (const wc of att.weakChapters || []) {
          if (wc.marksLost <= 0) continue;
          const exactTopics = getSuggestedTopicsForChapter(wc.chapterId, wc.chapterName);
          pushTopic({
            chapterId: wc.chapterId,
            chapterName: wc.chapterName,
            topicName: exactTopics[0] || wc.chapterName,
            reasonLabel: `Mock score loss (-${wc.marksLost} marks)`,
            urgencyRank: 90 + wc.marksLost,
          });
        }
      }

      // 3. High-weightage / incomplete chapters & exact CBSE board topics to cover next
      const incompleteCandidates: Array<{
        chapterId: string;
        chapterName: string;
        chapterNo: number;
        score: number;
        doneStages: number;
      }> = [];

      sub.groups.forEach((g) => {
        g.chapters.forEach((ch) => {
          if (Array.isArray(allowed) && allowed.length > 0 && !allowed.includes(ch.id)) return;
          const cp = subProg[ch.id];
          const doneStages = STAGES_CONFIG.filter((st) => cp?.stages?.[st.key] === 'done').length;
          const isCompleted = cp?.completed || doneStages === STAGES_CONFIG.length;
          if (isCompleted) return;

          const zone = ch.priorityZone || getChapterPriorityZone(ch.id);
          const zoneW = getPriorityZoneWeight(zone);
          const startedBonus = doneStages > 0 ? 15 : 0;
          const hyBonus = ch.highYield ? 10 : 0;
          incompleteCandidates.push({
            chapterId: ch.id,
            chapterName: ch.name,
            chapterNo: ch.no,
            score: startedBonus + zoneW * 12 + hyBonus - ch.no * 0.2,
            doneStages,
          });
        });
      });

      incompleteCandidates.sort((a, b) => b.score - a.score);

      for (const cand of incompleteCandidates.slice(0, 3)) {
        const subTopics = getSuggestedTopicsForChapter(cand.chapterId, cand.chapterName);
        pushTopic({
          chapterId: cand.chapterId,
          chapterName: cand.chapterName,
          topicName: subTopics[0] || cand.chapterName,
          reasonLabel:
            cand.doneStages > 0
              ? `In progress (${cand.doneStages}/${STAGES_CONFIG.length} stages)`
              : 'Pending high-weightage board topic',
          urgencyRank: cand.score,
        });
      }

      collected.sort((a, b) => b.urgencyRank - a.urgencyRank);
      const topTopics = collected.slice(0, 3);

      const flaggedQuizTopicsCount = activeWeakBank.filter((m) => m.subjectId === sub.id).length;
      const statusNote =
        flaggedQuizTopicsCount > 0
          ? `${flaggedQuizTopicsCount} quiz topic${flaggedQuizTopicsCount > 1 ? 's' : ''} need focus`
          : percentComplete === 100
          ? 'Syllabus complete · Light revision'
          : `${percentComplete}% syllabus completed`;

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        color: sub.color,
        percentComplete,
        statusNote,
        topics: topTopics,
      };
    });

    return groups
      .filter((g) => g.topics.length > 0 || g.percentComplete < 100)
      .sort((a, b) => a.percentComplete - b.percentComplete);
  }, [enrolledSubjects, profile, stats.paces]);

  // Helper for allowed chapters
  const getAllowedChapters = (sub: (typeof CLASS_10_SUBJECTS)[0]) => {
    const custom = profile?.examSyllabus?.[sub.id];
    if (Array.isArray(custom) && custom.length > 0) return custom;
    return sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
  };

  // Trajectory Milestones across X-axis
  const TRAJECTORY_MILESTONES = [
    { key: 'baseline', label: 'Start Baseline', shortLabel: 'Start' },
    { key: 'ncert', label: 'Stage 1: NCERT Exercises', shortLabel: 'NCERT' },
    { key: 'ref_book', label: 'Stage 2: Reference Book Study', shortLabel: 'Ref Book' },
    { key: 'pyq_cbq', label: 'Stage 3: PYQ & Competency CBQ', shortLabel: 'PYQ & CBQ' },
    { key: 'worksheet', label: 'Stage 4: Worksheet & Practice', shortLabel: 'Worksheet' },
    { key: 'mastery', label: 'Board Target Mastery', shortLabel: 'Mastery' },
  ];

  // 4-Stage completion stats
  const stageStats = STAGES_CONFIG.map((stage) => {
    let totalCount = 0;
    let doneCount = 0;
    let inProgressCount = 0;

    enrolledSubjects.forEach((sub) => {
      const allowedChapters = getAllowedChapters(sub);
      const subProg = profile?.progress?.[sub.id] || {};
      sub.groups.forEach((g) => {
        g.chapters.forEach((ch) => {
          if (allowedChapters.includes(ch.id)) {
            totalCount++;
            const st = subProg[ch.id]?.stages?.[stage.key];
            if (st === 'done') doneCount++;
            else if (st === 'in_progress') inProgressCount++;
          }
        });
      });
    });

    const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    return {
      key: stage.key,
      label: stage.label,
      shortLabel: stage.shortLabel,
      doneCount,
      inProgressCount,
      totalCount,
      percent,
    };
  });

  // Neon curves per subject
  const subjectCurves = enrolledSubjects.map((sub, subIdx) => {
    const allowedChapters = getAllowedChapters(sub);
    const subProg = profile?.progress?.[sub.id] || {};
    const totalChapters = allowedChapters.length || 1;

    let allStagesDone = 0;
    const allStagesTotal = totalChapters * STAGES_CONFIG.length;
    sub.groups.forEach((g) => {
      g.chapters.forEach((ch) => {
        if (allowedChapters.includes(ch.id)) {
          STAGES_CONFIG.forEach((st) => {
            if (subProg[ch.id]?.stages?.[st.key] === 'done') allStagesDone++;
          });
        }
      });
    });
    const overallPct = allStagesTotal > 0 ? Math.round((allStagesDone / allStagesTotal) * 100) : 0;

    const points = TRAJECTORY_MILESTONES.map((m) => {
      if (m.key === 'baseline') {
        return {
          milestoneKey: m.key,
          stageLabel: m.shortLabel,
          fullLabel: m.label,
          done: 0,
          total: totalChapters,
          percent: 0,
        };
      }
      if (m.key === 'mastery') {
        return {
          milestoneKey: m.key,
          stageLabel: m.shortLabel,
          fullLabel: m.label,
          done: allStagesDone,
          total: allStagesTotal,
          percent: overallPct,
        };
      }

      const stageKey = m.key as (typeof STAGES_CONFIG)[0]['key'];
      let done = 0;
      sub.groups.forEach((g) => {
        g.chapters.forEach((ch) => {
          if (allowedChapters.includes(ch.id)) {
            if (subProg[ch.id]?.stages?.[stageKey] === 'done') {
              done++;
            }
          }
        });
      });
      const pct = Math.round((done / totalChapters) * 100);
      return {
        milestoneKey: m.key,
        stageLabel: m.shortLabel,
        fullLabel: m.label,
        done,
        total: totalChapters,
        percent: pct,
      };
    });

    return {
      subjectId: sub.id,
      name: sub.name,
      code: sub.code,
      color: sub.color,
      points,
      overallPct,
      subIdx,
    };
  });

  const overallMilestonePoints = TRAJECTORY_MILESTONES.map((m) => {
    if (m.key === 'baseline') return 0;
    if (m.key === 'mastery') return stats.overallPercent;
    const foundStage = stageStats.find((s) => s.key === m.key);
    return foundStage ? foundStage.percent : 0;
  });

  // SVG Chart Geometry
  const chartWidth = 680;
  const chartHeight = 250;
  const padLeft = 42;
  const padRight = 28;
  const padTop = 24;
  const padBottom = 48;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;

  const getCoordinates = (
    milestoneIndex: number,
    percent: number,
    subIdx: number = 0,
    isOverall: boolean = false
  ) => {
    const x = padLeft + (milestoneIndex / (TRAJECTORY_MILESTONES.length - 1)) * plotWidth;
    const offset = isOverall ? 0 : (subIdx - (enrolledSubjects.length - 1) / 2) * 2;
    const clampedPct = Math.max(0, Math.min(100, percent));
    const y = padTop + plotHeight - (clampedPct / 100) * plotHeight + offset;
    return { x, y };
  };

  const makePathD = (coords: { x: number; y: number }[]) => {
    if (coords.length === 0) return '';
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i === 0 ? i : i - 1];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const overallCoords = overallMilestonePoints.map((pct, i) => getCoordinates(i, pct, 0, true));
  const overallLineD = makePathD(overallCoords);
  const overallAreaD =
    overallCoords.length > 0
      ? `${overallLineD} L ${overallCoords[overallCoords.length - 1].x} ${
          padTop + plotHeight
        } L ${overallCoords[0].x} ${padTop + plotHeight} Z`
      : '';

  const handleLineHover = (
    e: React.MouseEvent<SVGPathElement>,
    coords: { x: number; y: number }[],
    subjectName: string,
    color: string,
    points: { stageLabel: string; fullLabel: string; percent: number; done: number; total: number }[]
  ) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg || coords.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * chartWidth;

    let closestIdx = 0;
    let minDiff = Infinity;
    coords.forEach((c, idx) => {
      const diff = Math.abs(c.x - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });

    const coord = coords[closestIdx];
    const pt = points[closestIdx];
    if (coord && pt) {
      setHoveredPoint({
        subjectName,
        stageLabel: `${pt.stageLabel}: ${pt.fullLabel}`,
        percent: pt.percent,
        doneCount: pt.done,
        totalCount: pt.total,
        color,
        x: coord.x,
        y: coord.y,
      });
    }
  };

  const handleOverallLineHover = (e: React.MouseEvent<SVGPathElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg || overallCoords.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * chartWidth;

    let closestIdx = 0;
    let minDiff = Infinity;
    overallCoords.forEach((c, idx) => {
      const diff = Math.abs(c.x - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });

    const coord = overallCoords[closestIdx];
    const m = TRAJECTORY_MILESTONES[closestIdx];
    const pct = overallMilestonePoints[closestIdx];
    if (coord && m) {
      setHoveredPoint({
        subjectName: 'Overall Board Mastery',
        stageLabel: `${m.shortLabel}: ${m.label}`,
        percent: pct,
        doneCount: Math.round((pct / 100) * (stats.totalStages || 1)),
        totalCount: stats.totalStages || 1,
        color: '#22d3ee',
        x: coord.x,
        y: coord.y,
      });
    }
  };

  const selectedZoneMeta = selectedZone ? PRIORITY_ZONE_META[selectedZone] : null;
  const selectedZoneBucket = selectedZone ? zoneSummary.buckets[selectedZone] : null;

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-300 min-w-0 pb-12">
      {/* Compact Top Header + Sub-Tabs */}
      <div
        data-guide-target="insights-header"
        className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <LineChartIcon className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] truncate">
              Study Insights &amp; Improvement
            </h1>
            <InfoTooltip
              text="Switch between Overview & Graph, Subject Pace & 90-Day Zones, and Focus Topics to see exact concepts needing attention."
              label="Insights overview info"
            />
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-bold shrink-0 self-start sm:self-auto whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span className="tabular-nums">{daysLeft} Days to 1st Paper</span>
          </div>
        </div>

        <SubTabs<'overview' | 'pace' | 'topics'>
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="Insights sections"
          tabs={[
            {
              id: 'overview',
              label: 'Overview & Graph',
              icon: LineChartIcon,
              badge: `${stats.overallPercent}%`,
            },
            {
              id: 'pace',
              label: 'Subject Pace & Zones',
              icon: Layers,
              badge: stats.paces.length,
            },
            {
              id: 'topics',
              label: 'Focus Topics',
              icon: Sparkles,
              badge: improvementGroups.length,
            },
          ]}
        />
      </div>

      {/* Main Sub-Tab Workspace (Always mounted with data-guide-target="insights-panels") */}
      <div data-guide-target="insights-panels" className="space-y-4 min-w-0">
        {activeTab === 'overview' && (
          <div className="space-y-4 min-w-0">
            {/* Done Today Card */}
            {(() => {
              const doneTodayCard = (
                <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] shrink-0">
                        <CalendarCheck className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                          Done Today &amp; Syllabus Progress
                        </h2>
                        <InfoTooltip
                          text={
                            doneToday.isStreakActiveToday
                              ? 'Today’s study streak is locked in — keep momentum going.'
                              : 'Complete a chapter stage, quiz, or revision slot to log today’s progress.'
                          }
                          label="Today progress info"
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-[var(--accent-primary)]">
                        {doneToday.todayProgressPct}%
                      </span>
                      <div className="text-[10px] font-bold text-[var(--text-muted)]">
                        Today’s Goal
                      </div>
                    </div>
                  </div>

                  {/* Done Today Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[var(--text-secondary)]">Today’s Output</span>
                      <span className="font-mono tabular-nums text-[var(--text-primary)]">
                        {doneToday.totalTodayUnits} / {doneToday.recommendedDailyUnits} daily tasks
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-[var(--accent-primary)]"
                        style={{ width: `${doneToday.todayProgressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Compact 3-Metric Strip */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-sky-500/45 p-2.5 sm:p-3 min-w-0">
                      <div className="text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] truncate">
                        Chapters Today
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                        {doneToday.chaptersUpdatedToday}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {doneToday.stagesCompletedInTodayChapters} stages done
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-amber-500/45 p-2.5 sm:p-3 min-w-0">
                      <div className="text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] truncate">
                        Tests Today
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono tabular-nums text-[var(--accent-primary)] mt-0.5">
                        {doneToday.testsToday}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {doneToday.flashcardsToday} cards today
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-emerald-500/45 p-2.5 sm:p-3 min-w-0">
                      <div className="text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] truncate">
                        Total Syllabus
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono tabular-nums text-emerald-500 mt-0.5">
                        {stats.overallPercent}%
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {stats.completedChapters}/{stats.totalChapters} Ch done
                      </div>
                    </div>
                  </div>
                </div>
              );

              return isGuestLocked ? (
                <LockedFeatureOverlay
                  featureLabel="Done Today & Syllabus Completion"
                  onCompleteProfile={triggerCompleteProfile}
                >
                  {doneTodayCard}
                </LockedFeatureOverlay>
              ) : (
                doneTodayCard
              );
            })()}

            {/* Calm Theme-Adaptive Trajectory Graph */}
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-[var(--border-color)]">
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <button
                    type="button"
                    onClick={() => setHighlightedSubject(null)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      highlightedSubject === null
                        ? 'bg-[var(--accent-primary)] text-slate-950 border-[var(--accent-primary)] font-extrabold'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        highlightedSubject === null ? 'bg-slate-950' : 'bg-[var(--accent-primary)]'
                      }`}
                    />
                    <span className="tabular-nums">Overall ({stats.overallPercent}%)</span>
                  </button>

                  {subjectCurves.map((sc) => {
                    const isSelected = highlightedSubject === sc.subjectId;
                    return (
                      <button
                        key={sc.subjectId}
                        type="button"
                        onClick={() =>
                          setHighlightedSubject(isSelected ? null : sc.subjectId)
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                          isSelected
                            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 font-extrabold'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sc.color }}
                        />
                        <span className="tabular-nums">
                          {getLocalizedSubjectName(sc.subjectId, sc.name, language)} ({sc.overallPct}%)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative pt-2 pb-1 px-1 sm:px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] overflow-hidden">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-auto max-h-[280px] select-none"
                >
                  <defs>
                    <linearGradient id="calmOverallGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[0, 25, 50, 75, 100].map((pct) => {
                    const y = padTop + plotHeight - (pct / 100) * plotHeight;
                    return (
                      <g key={pct}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={chartWidth - padRight}
                          y2={y}
                          stroke="var(--border-color)"
                          strokeOpacity={pct === 0 ? '0.9' : '0.5'}
                          strokeDasharray={pct === 0 || pct === 100 ? undefined : '4 4'}
                          strokeWidth={pct === 0 ? '1.2' : '1'}
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 3.5}
                          fill="var(--text-muted)"
                          fontSize="10"
                          fontFamily="monospace"
                          fontWeight="700"
                          textAnchor="end"
                        >
                          {pct}%
                        </text>
                      </g>
                    );
                  })}

                  {TRAJECTORY_MILESTONES.map((_, i) => {
                    const x = padLeft + (i / (TRAJECTORY_MILESTONES.length - 1)) * plotWidth;
                    return (
                      <line
                        key={i}
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotHeight}
                        stroke="var(--border-color)"
                        strokeOpacity="0.45"
                        strokeDasharray="2 4"
                      />
                    );
                  })}

                  {overallAreaD && (
                    <path d={overallAreaD} fill="url(#calmOverallGrad)" className="transition-all duration-500" />
                  )}

                  {subjectCurves.map((sc) => {
                    const isHighlighted = highlightedSubject === sc.subjectId;
                    const isDimmed = highlightedSubject !== null && !isHighlighted;
                    const coords = sc.points.map((pt, i) =>
                      getCoordinates(i, pt.percent, sc.subIdx, false)
                    );
                    const pathD = makePathD(coords);

                    return (
                      <g key={sc.subjectId}>
                        <path
                          d={pathD}
                          fill="none"
                          stroke="transparent"
                          strokeWidth="20"
                          className="cursor-pointer"
                          onMouseMove={(e) => handleLineHover(e, coords, sc.name, sc.color, sc.points)}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                        <path
                          d={pathD}
                          fill="none"
                          stroke={sc.color}
                          strokeWidth={isHighlighted ? '3.5' : '2.2'}
                          strokeOpacity={isDimmed ? '0.15' : isHighlighted ? '1' : '0.78'}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="transition-all duration-300 pointer-events-none"
                        />
                        {coords.map((coord, i) => {
                          const pt = sc.points[i];
                          return (
                            <circle
                              key={i}
                              cx={coord.x}
                              cy={coord.y}
                              r={isHighlighted ? '5.5' : '3.8'}
                              fill={sc.color}
                              stroke="var(--bg-card)"
                              strokeWidth="1.5"
                              opacity={isDimmed ? '0.2' : '0.9'}
                              className="cursor-pointer"
                              onMouseEnter={() =>
                                setHoveredPoint({
                                  subjectName: sc.name,
                                  stageLabel: `${pt.stageLabel}: ${pt.fullLabel}`,
                                  percent: pt.percent,
                                  doneCount: pt.done,
                                  totalCount: pt.total,
                                  color: sc.color,
                                  x: coord.x,
                                  y: coord.y,
                                })
                              }
                              onClick={() =>
                                setHoveredPoint({
                                  subjectName: sc.name,
                                  stageLabel: `${pt.stageLabel}: ${pt.fullLabel}`,
                                  percent: pt.percent,
                                  doneCount: pt.done,
                                  totalCount: pt.total,
                                  color: sc.color,
                                  x: coord.x,
                                  y: coord.y,
                                })
                              }
                              onMouseLeave={() => setHoveredPoint(null)}
                            />
                          );
                        })}
                      </g>
                    );
                  })}

                  {overallLineD && (
                    <g>
                      <path
                        d={overallLineD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="20"
                        className="cursor-pointer"
                        onMouseMove={handleOverallLineHover}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                      <path
                        d={overallLineD}
                        fill="none"
                        stroke="var(--accent-primary)"
                        strokeWidth="3"
                        strokeOpacity={highlightedSubject !== null ? '0.35' : '1'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="transition-all duration-300 pointer-events-none"
                      />
                      {overallCoords.map((coord, i) => {
                        const m = TRAJECTORY_MILESTONES[i];
                        const pct = overallMilestonePoints[i];
                        return (
                          <circle
                            key={i}
                            cx={coord.x}
                            cy={coord.y}
                            r="5"
                            fill="var(--accent-primary)"
                            stroke="var(--bg-card)"
                            strokeWidth="2"
                            opacity={highlightedSubject !== null ? '0.35' : '1'}
                            className="cursor-pointer"
                            onMouseEnter={() =>
                              setHoveredPoint({
                                subjectName: 'Overall Board Mastery',
                                stageLabel: `${m.shortLabel}: ${m.label}`,
                                percent: pct,
                                doneCount: Math.round((pct / 100) * (stats.totalStages || 1)),
                                totalCount: stats.totalStages || 1,
                                color: 'var(--accent-primary)',
                                x: coord.x,
                                y: coord.y,
                              })
                            }
                            onClick={() =>
                              setHoveredPoint({
                                subjectName: 'Overall Board Mastery',
                                stageLabel: `${m.shortLabel}: ${m.label}`,
                                percent: pct,
                                doneCount: Math.round((pct / 100) * (stats.totalStages || 1)),
                                totalCount: stats.totalStages || 1,
                                color: 'var(--accent-primary)',
                                x: coord.x,
                                y: coord.y,
                              })
                            }
                            onMouseLeave={() => setHoveredPoint(null)}
                          />
                        );
                      })}
                    </g>
                  )}

                  {hoveredPoint && (
                    <g pointerEvents="none">
                      <line
                        x1={hoveredPoint.x}
                        y1={padTop}
                        x2={hoveredPoint.x}
                        y2={padTop + plotHeight}
                        stroke={hoveredPoint.color}
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        strokeOpacity="0.45"
                      />
                      <circle
                        cx={hoveredPoint.x}
                        cy={hoveredPoint.y}
                        r="7"
                        fill={hoveredPoint.color}
                        fillOpacity="0.2"
                        stroke={hoveredPoint.color}
                        strokeWidth="2"
                      />
                    </g>
                  )}

                  {TRAJECTORY_MILESTONES.map((m, i) => {
                    const x = padLeft + (i / (TRAJECTORY_MILESTONES.length - 1)) * plotWidth;
                    return (
                      <text
                        key={m.key}
                        x={x}
                        y={padTop + plotHeight + 20}
                        fill="var(--text-secondary)"
                        fontSize="10"
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        {m.shortLabel}
                      </text>
                    );
                  })}
                </svg>

                {hoveredPoint && (
                  <div
                    className="absolute pointer-events-none z-20 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs shadow-lg -translate-x-1/2 -translate-y-full mb-2 max-w-[180px] sm:max-w-none"
                    style={{
                      left: `${Math.min(80, Math.max(20, (hoveredPoint.x / chartWidth) * 100))}%`,
                      top: `${Math.max(28, (hoveredPoint.y / chartHeight) * 100)}%`,
                    }}
                  >
                    <div className="font-extrabold text-xs text-[var(--text-primary)]">
                      {hoveredPoint.subjectName} · {hoveredPoint.percent}%
                    </div>
                    <div className="text-[var(--text-secondary)] text-[11px] font-semibold">
                      {hoveredPoint.stageLabel}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {hoveredPoint.doneCount} of {hoveredPoint.totalCount} completed
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pace' && (
          <div className="space-y-4 min-w-0">
            {/* Subject-Wise Syllabus Progress & 4-Stage Mastery Pipeline */}
            {(() => {
              const breakdownCard = (
                <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        <span>Subject Completion &amp; Pace</span>
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                        {stats.completedStages}/{stats.totalStages} Stages
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {stats.paces.map((p) => {
                        const subMeta = CLASS_10_SUBJECTS.find((s) => s.id === p.subjectId);
                        const subColor = subMeta?.color || '#22d3ee';
                        return (
                          <button
                            key={p.subjectId}
                            type="button"
                            onClick={() => onNavigateToSubject(p.subjectId)}
                            className="p-3 rounded-xl bg-[var(--bg-elevated)] border transition-all cursor-pointer text-left space-y-1.5 min-w-0"
                            style={{
                              borderColor: `color-mix(in srgb, ${subColor} 58%, var(--border-color))`,
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                                {getLocalizedSubjectName(p.subjectId, p.subjectName, language)}
                              </span>
                              <span className="text-xs font-mono tabular-nums font-black text-[var(--accent-primary)] shrink-0">
                                {p.percentComplete}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-[var(--bg-card)] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500 bg-[var(--accent-primary)]"
                                style={{ width: `${p.percentComplete}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] tabular-nums">
                              <span>
                                {p.completedChapters}/{p.totalChaptersInSyllabus} Ch
                              </span>
                              <span>{p.stagesPerDayNeeded} stg/day</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4-Stage Pipeline Compact Bar Row */}
                  <div className="pt-3 border-t border-[var(--border-color)]/70 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--text-primary)]">
                      <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <span>4-Stage Syllabus Pipeline</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {stageStats.map((st, idx) => (
                        <div key={st.key} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[var(--text-primary)] truncate">
                              {idx + 1}. {st.shortLabel}
                            </span>
                            <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                              <strong className="text-emerald-500">{st.doneCount}</strong>/{st.totalCount} ({st.percent}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex">
                            <div
                              className="h-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${st.percent}%` }}
                            />
                            {st.inProgressCount > 0 && (
                              <div
                                className="h-full bg-amber-400 transition-all duration-500"
                                style={{
                                  width: `${Math.round((st.inProgressCount / (st.totalCount || 1)) * 100)}%`,
                                }}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );

              return isGuestLocked ? (
                <LockedFeatureOverlay
                  featureLabel="Subject Progress & 4-Stage Pipeline"
                  onCompleteProfile={triggerCompleteProfile}
                >
                  {breakdownCard}
                </LockedFeatureOverlay>
              ) : (
                breakdownCard
              );
            })()}

            {/* Priority Zone Dropdown Card */}
            {zoneSummary.hasEnrolledZoneSubjects && (() => {
              const zoneDropdownCard = (
                <div
                  data-guide-target="insights-zone-dropdown"
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Target className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                        Chapter Priority Zone Lookup
                      </h2>
                      <InfoTooltip
                        text="Select Red, Yellow, or Green Zone below to inspect chapter weightage and difficulty."
                        label="Priority zone lookup info"
                      />
                    </div>
                    <a
                      href={PRIORITY_ZONE_PDF_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>Zone PDF</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>

                  <div className="relative">
                    <select
                      aria-label="Choose priority zone to inspect"
                      value={selectedZone}
                      onChange={(e) => setSelectedZone(e.target.value as '' | PriorityZone)}
                      className="w-full appearance-none px-3.5 py-2.5 pr-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)]/50 focus:border-[var(--accent-primary)] text-xs sm:text-sm font-bold text-[var(--text-primary)] cursor-pointer outline-none"
                    >
                      <option value="">Choose a Zone (Red, Yellow, or Green)...</option>
                      <option value="red">Red Zone — High Weightage &amp; Tough</option>
                      <option value="yellow">Yellow Zone — Medium Weightage &amp; Moderate</option>
                      <option value="green">Green Zone — Easy &amp; Quick Marks</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[var(--text-muted)] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>

                  {selectedZone && selectedZoneMeta && selectedZoneBucket && (
                    <div
                      className={`rounded-xl border p-3.5 space-y-2.5 animate-in fade-in duration-200 ${selectedZoneMeta.cardSurfaceClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-black flex items-center gap-1.5 ${selectedZoneMeta.accentTextClass}`}
                        >
                          <span aria-hidden="true">{selectedZoneMeta.emoji}</span>
                          <span>{selectedZoneMeta.label}</span>
                        </span>
                        <span className="text-xs font-mono tabular-nums font-black text-[var(--text-primary)]">
                          {selectedZoneBucket.completedChapters}/{selectedZoneBucket.totalChapters} ({selectedZoneBucket.percentComplete}%)
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${selectedZoneMeta.barClass}`}
                          style={{ width: `${selectedZoneBucket.percentComplete}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {selectedZoneMeta.actionHint}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-color)]/50 max-h-48 overflow-y-auto">
                        {selectedZoneBucket.chapters.map((ch) => {
                          const subShort =
                            ch.subjectId === 'science'
                              ? 'Sci'
                              : ch.subjectId === 'maths'
                              ? 'Math'
                              : 'SST';
                          return (
                            <button
                              key={ch.chapterId}
                              type="button"
                              onClick={() => onNavigateToSubject(ch.subjectId)}
                              title={`${ch.subjectName} — Ch ${ch.chapterNo}: ${ch.chapterName}`}
                              className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer text-left truncate max-w-full ${
                                ch.isCompleted
                                  ? 'bg-[var(--bg-card)] border-emerald-500/40 text-emerald-500'
                                  : ch.isInProgress
                                  ? 'bg-[var(--bg-card)] border-amber-500/40 text-amber-500'
                                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
                              }`}
                            >
                              {ch.isCompleted ? '✓ ' : ''}
                              {subShort}: {ch.chapterName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );

              return isGuestLocked ? (
                <LockedFeatureOverlay
                  featureLabel="Chapter Priority Zone Lookup"
                  onCompleteProfile={triggerCompleteProfile}
                >
                  {zoneDropdownCard}
                </LockedFeatureOverlay>
              ) : (
                zoneDropdownCard
              );
            })()}
          </div>
        )}

        {activeTab === 'topics' && (
          <div className="min-w-0">
            {(() => {
              const improvementPanel = (
                <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-color)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                        Subjects &amp; Exact Topics to Improve
                      </h2>
                      <InfoTooltip
                        text="Targeted chapters and exact concepts to practice next in each subject based on quiz accuracy and syllabus weightage."
                        label="Focus topics info"
                      />
                    </div>
                  </div>

                  {improvementGroups.length === 0 ? (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-5 text-center space-y-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        All enrolled syllabus chapters are complete!
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Take an 80-Mark Mock or Digraj Test to uncover any final micro-topics.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {improvementGroups.map((group) => (
                        <div
                          key={group.subjectId}
                          className="rounded-xl bg-[var(--bg-elevated)] border p-3.5 space-y-2.5 min-w-0"
                          style={{
                            borderColor: `color-mix(in srgb, ${group.color} 58%, var(--border-color))`,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                                  {getLocalizedSubjectName(
                                    group.subjectId,
                                    group.subjectName,
                                    language
                                  )}
                                </span>
                                <span className="text-[11px] font-mono tabular-nums font-bold text-[var(--text-secondary)] shrink-0">
                                  {group.percentComplete}%
                                </span>
                              </div>
                              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                                {group.statusNote}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onNavigateToSubject(group.subjectId)}
                              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)]/60 text-[11px] font-bold text-[var(--accent-primary)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <span>Study</span>
                              <ArrowRight className="w-3 h-3 shrink-0" />
                            </button>
                          </div>

                          <div className="space-y-1.5 pt-2 border-t border-[var(--border-color)]/60">
                            {group.topics.map((t, idx) => (
                              <button
                                key={`${t.chapterId}-${t.topicName}-${idx}`}
                                type="button"
                                onClick={() => onNavigateToSubject(group.subjectId)}
                                className="w-full text-left rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)]/50 px-3 py-2 transition-colors cursor-pointer space-y-0.5 min-w-0"
                              >
                                <div className="text-xs font-extrabold text-[var(--text-primary)] break-words [overflow-wrap:anywhere] leading-snug">
                                  {t.topicName}
                                </div>
                                <div className="text-[11px] text-[var(--text-secondary)] break-words [overflow-wrap:anywhere]">
                                  {t.chapterName} · <span className="text-[var(--accent-primary)] font-semibold">{t.reasonLabel}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );

              return isGuestLocked ? (
                <LockedFeatureOverlay
                  featureLabel="Subjects & Topics to Improve"
                  onCompleteProfile={triggerCompleteProfile}
                >
                  {improvementPanel}
                </LockedFeatureOverlay>
              ) : (
                improvementPanel
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
