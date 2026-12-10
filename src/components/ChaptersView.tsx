import React, { useState, useEffect } from 'react';
import { PriorityZone, Profile, StageKey, StageStatus, LanguageMode, BoardPracticeTab } from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import {
  computeZoneSummary,
  getChapterPriorityZone,
  PRIORITY_ZONE_META,
  PRIORITY_ZONE_PDF_URL,
} from '../data/priorityZones';
import { getProfileStages } from '../data/stagesCatalog';
import { DEFAULT_SELECTED_SUBJECT_IDS, updateStreak } from '../utils/storage';
import confetti from 'canvas-confetti';
import { playGentleStudyChime } from '../utils/notifications';
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckCheck,
  FileText,
  Layers,
  BookOpen,
  Filter,
  Zap,
  Lock,
  ExternalLink,
  CheckSquare,
} from 'lucide-react';
import { LockedFeatureOverlay } from './LockedFeatureOverlay';
import { BatchCatchUpWizardModal } from './BatchCatchUpWizardModal';
import {
  getLocalizedSubjectName,
  getLocalizedGroupName,
  getLocalizedChapterName,
  getLocalizedChapterPrefix,
} from '../utils/chapterTranslations';
import { ResourceCategory } from '../data/resourcesData';
import { getSubjectColorTheme } from '../utils/subjectColors';
import { InfoTooltip } from './InfoTooltip';
import { AutoGrowPromptInput } from './ui/ResponsiveTextControls';
import { SubTabs } from './ui/SubTabs';

interface ChaptersViewProps {
  profile: Profile;
  selectedSubjectId: string;
  targetChapterFocus?: {
    subjectId: string;
    chapterId: string;
    stageKey?: string;
    timestamp: number;
  } | null;
  onSelectSubject: (id: string) => void;
  onUpdateStage: (subjectId: string, chapterId: string, stageKey: StageKey, status: StageStatus) => void;
  onMarkChapterAllDone: (subjectId: string, chapterId: string) => void;
  onUpdateChapterNotes: (subjectId: string, chapterId: string, notes: string) => void;
  onNavigateToResources?: (subjectId: string, category: ResourceCategory | 'all', chapterName: string) => void;
  onNavigateToPractice?: (tab: BoardPracticeTab, subjectId?: string, chapterId?: string) => void;
  onUpdateSelectedSubjects?: (newSubjectIds: string[]) => void;
  onUpdateProfile?: (updatedProfile: Profile) => void;
  onBatchUpdateStages?: (
    updates: { subjectId: string; chapterId: string; stageKey: StageKey; status?: StageStatus }[]
  ) => void;
  isIncompleteProfile?: boolean;
  onCompleteProfile?: () => void;
  language?: LanguageMode;
}

interface AdaptiveStage3DDeckProps {
  stages: ReturnType<typeof getProfileStages>;
  chapterStages: Record<string, StageStatus> | undefined;
  targetStageKey?: string;
  onCycleStage: (stageKey: StageKey, currentStatus: StageStatus | undefined) => void;
}

const AdaptiveStage3DDeck: React.FC<AdaptiveStage3DDeckProps> = ({
  stages,
  chapterStages = {},
  targetStageKey,
  onCycleStage,
}) => {
  // Screen size awareness:
  // PC/Laptop (>= 1024px): Full-width button grid spanning the entire chapter width!
  // Tablet (640px - 1024px): 2 stages in 3D carousel + Left/Right tactile buttons
  // Mobile (< 640px): 1-2 stages in 3D carousel with finger swiping & buttons
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 1200;
    return window.innerWidth;
  });

  const [mobileViewMode, setMobileViewMode] = useState<'3d' | 'grid'>('3d');

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isLaptopOrPC = viewportWidth >= 1024;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;

  // On laptop/PC, all stages are displayed cleanly as buttons across the tab
  const allFit = isLaptopOrPC || stages.length <= (isTablet ? 3 : 2) || mobileViewMode === 'grid';

  // If all stages fit or PC screen, render clean responsive buttons spanning the whole tab
  if (allFit) {
    return (
      <div className="pt-2 border-t border-[var(--border-color)] w-full space-y-1.5">
        <div
          className="grid gap-2 w-full"
          style={{
            gridTemplateColumns: `repeat(auto-fit, minmax(${isLaptopOrPC ? '160px' : '140px'}, 1fr))`,
          }}
        >
          {stages.map((st) => {
            const status: StageStatus = chapterStages[st.key] || 'none';
            const isDone = status === 'done';
            const isInProgress = status === 'in_progress';
            const isTargeted = targetStageKey === st.key;

            return (
              <button
                key={st.key}
                type="button"
                onClick={() => onCycleStage(st.key, status)}
                className={`h-10 px-2.5 rounded-xl flex items-center justify-between gap-1.5 border text-xs font-bold transition-all cursor-pointer select-none bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] opacity-100 w-full shadow-sm ${
                  isTargeted
                    ? 'ring-2 ring-cyan-400 border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-[0_0_14px_rgba(6,182,212,0.4)] stage-targeted-beacon'
                    : isDone
                    ? 'border-2 border-emerald-500 text-emerald-300 shadow-[0_2px_8px_rgba(16,185,129,0.25)]'
                    : isInProgress
                    ? 'text-amber-300 animate-border-blink-only'
                    : 'border border-[var(--border-color)] text-[var(--text-primary)] hover:border-slate-500'
                }`}
                title={`Tap to cycle stage: ${st.label}${isTargeted ? ' (Today Target)' : ''}`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-sm shrink-0">{st.emoji || '📖'}</span>
                  <span className="text-xs font-black leading-tight break-words">{st.shortLabel}</span>
                </div>
                <span className="ml-1 shrink-0">
                  {isTargeted && !isDone ? (
                    <span className="px-1.5 py-0.5 rounded text-[9px] bg-cyan-400 text-slate-950 font-black animate-pulse">
                      Target 🎯
                    </span>
                  ) : isDone ? (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[10px] font-black">
                      ✓
                    </span>
                  ) : isInProgress ? (
                    <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-400 text-slate-950 font-black">
                      Doing
                    </span>
                  ) : (
                    <span className="text-[10px] text-[var(--text-muted)] font-medium">Start</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile quick toggle if user wants to see 3D deck */}
        {!isLaptopOrPC && stages.length > 2 && (
          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              onClick={() => setMobileViewMode('3d')}
              className="text-[10px] font-bold text-cyan-400 hover:underline flex items-center gap-1"
            >
              <span>Switch to 3D Rotating Deck ⇄</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // 3D Overlapping Carousel for Mobile / Small Screens with smooth touch swipe and tactile buttons
  const visibleCount = isTablet ? 2 : 1;
  const initialIndex = stages.findIndex((s) => chapterStages[s.key] !== 'done');
  const [activeIndex, setActiveIndex] = useState(
    initialIndex >= 0 ? Math.min(initialIndex, stages.length - visibleCount) : 0
  );

  // Auto-focus target stage if specified
  useEffect(() => {
    if (targetStageKey) {
      const idx = stages.findIndex((s) => s.key === targetStageKey);
      if (idx >= 0) {
        setActiveIndex(Math.min(idx, stages.length - visibleCount));
      }
    }
  }, [targetStageKey, stages, visibleCount]);

  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchDeltaX, setTouchDeltaX] = useState<number>(0);
  const [isSwiping, setIsSwiping] = useState<boolean>(false);

  const maxIndex = Math.max(0, stages.length - visibleCount);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchDeltaX(0);
    setIsSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const currentX = e.touches[0].clientX;
    setTouchDeltaX(currentX - touchStartX);
  };

  const handleTouchEnd = () => {
    if (touchStartX !== null) {
      if (touchDeltaX > 28) {
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : maxIndex));
      } else if (touchDeltaX < -28) {
        setActiveIndex((prev) => (prev < maxIndex ? prev + 1 : 0));
      }
    }
    setTouchStartX(null);
    setTouchDeltaX(0);
    setIsSwiping(false);
  };

  const nextStage = () => {
    setActiveIndex((prev) => (prev < maxIndex ? prev + 1 : 0));
  };

  const prevStage = () => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : maxIndex));
  };

  // Dynamically size the 3D card based on mobile screen width so it never crowds left/right arrow buttons
  const cardWidth = Math.min(220, Math.max(132, Math.floor((viewportWidth - 156) / visibleCount)));
  const cardGap = 8;
  const containerWidth = visibleCount * cardWidth + (visibleCount - 1) * cardGap;

  return (
    <div className="pt-2 border-t border-[var(--border-color)] space-y-1.5">
      {/* 3D Stage Carousel Deck Container */}
      <div
        className="relative h-12 flex items-center justify-between select-none px-0.5 sm:px-1"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ perspective: '1000px' }}
      >
        {/* Left Tactile Arrow Button */}
        <button
          type="button"
          onClick={prevStage}
          aria-label="Previous stage"
          className="z-40 w-8 h-10 rounded-xl bg-[var(--bg-elevated)] border-2 border-[var(--border-color)] hover:border-cyan-400 flex items-center justify-center text-cyan-400 shadow-md transition-colors cursor-pointer shrink-0"
          title="Previous stage"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* 3D Stage Cards Window */}
        <div
          className="relative h-10 flex-1 flex items-center justify-center overflow-hidden rounded-xl mx-1 min-w-0"
          style={{ maxWidth: `${Math.max(containerWidth + 44, 176)}px` }}
        >
          {stages.map((st, idx) => {
            const status: StageStatus = chapterStages[st.key] || 'none';
            const isDone = status === 'done';
            const isInProgress = status === 'in_progress';
            const isTargeted = targetStageKey === st.key;

            const isInFrontWindow = idx >= activeIndex && idx < activeIndex + visibleCount;
            let transform = '';
            let zIndex = 30;
            let filter = 'none';

            // Add live touch swipe nudging for buttery smooth response
            const swipeNudge = isSwiping ? Math.max(-24, Math.min(24, touchDeltaX * 0.4)) : 0;
            const sideStep = visibleCount === 1 ? 16 : 26;
            const sideMax = visibleCount === 1 ? 32 : 68;

            if (isInFrontWindow) {
              const windowSlot = idx - activeIndex;
              const slotX = (windowSlot - (visibleCount - 1) / 2) * (cardWidth + cardGap) + swipeNudge;
              transform = `translateX(${slotX}px) scale(1) translateZ(0px) rotateY(${swipeNudge * 0.15}deg)`;
              zIndex = 30;
              filter = 'none';
            } else if (idx >= activeIndex + visibleCount) {
              const rightmostSlotX = ((visibleCount - 1) / 2) * (cardWidth + cardGap) + swipeNudge;
              const diff = idx - (activeIndex + visibleCount - 1);
              const offsetPx = rightmostSlotX + Math.min(diff * sideStep, sideMax);
              const scale = Math.max(0.82, 1 - diff * 0.06);
              const rotY = -Math.min(diff * 8, 20);
              transform = `translateX(${offsetPx}px) scale(${scale}) translateZ(${-diff * 35}px) rotateY(${rotY}deg)`;
              zIndex = 30 - diff;
              filter = `brightness(${Math.max(0.75, 1 - diff * 0.12)})`;
            } else {
              const leftmostSlotX = -((visibleCount - 1) / 2) * (cardWidth + cardGap) + swipeNudge;
              const diff = activeIndex - idx;
              const offsetPx = leftmostSlotX - Math.min(diff * sideStep, sideMax);
              const scale = Math.max(0.82, 1 - diff * 0.06);
              const rotY = Math.min(diff * 8, 20);
              transform = `translateX(${offsetPx}px) scale(${scale}) translateZ(${-diff * 35}px) rotateY(${rotY}deg)`;
              zIndex = 30 - diff;
              filter = `brightness(${Math.max(0.75, 1 - diff * 0.12)})`;
            }

            return (
              <button
                key={st.key}
                type="button"
                onClick={() => {
                  if (isInFrontWindow) {
                    onCycleStage(st.key, status);
                  } else if (idx < activeIndex) {
                    setActiveIndex(Math.max(0, idx));
                  } else {
                    setActiveIndex(Math.min(maxIndex, idx - visibleCount + 1));
                  }
                }}
                style={{
                  width: `${cardWidth}px`,
                  transform,
                  zIndex,
                  opacity: 1,
                  filter,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transition: isSwiping
                    ? 'none'
                    : 'transform 0.42s cubic-bezier(0.16, 1, 0.3, 1), filter 0.35s ease',
                  transformStyle: 'preserve-3d',
                }}
                className={`absolute h-9 px-2.5 rounded-xl flex items-center justify-between gap-1.5 cursor-pointer select-none bg-[var(--bg-elevated)] opacity-100 shadow-md ${
                  isTargeted
                    ? 'ring-2 ring-cyan-400 border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-[0_0_14px_rgba(6,182,212,0.5)] stage-targeted-beacon'
                    : isDone
                    ? 'border-2 border-emerald-500 text-emerald-300 shadow-[0_2px_10px_rgba(16,185,129,0.3)]'
                    : isInProgress
                    ? 'text-amber-300 animate-border-blink-only'
                    : 'border border-[var(--border-color)] text-[var(--text-primary)] hover:border-slate-400'
                }`}
                title={isInFrontWindow ? `Tap to update ${st.label}` : `Tap to bring ${st.label} to front`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-sm shrink-0">{st.emoji || '📖'}</span>
                  <span className="text-xs font-black leading-tight break-words text-[var(--text-primary)] tracking-tight">
                    {st.shortLabel}
                  </span>
                </div>

                <div className="shrink-0 flex items-center">
                  {isTargeted && !isDone ? (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-cyan-400 text-slate-950 shadow-sm animate-pulse">
                      Target 🎯
                    </span>
                  ) : isDone ? (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-[10px] shadow-sm">
                      ✓
                    </span>
                  ) : isInProgress ? (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-400 text-slate-950 shadow-sm">
                      Doing
                    </span>
                  ) : (
                    <span className="text-[10px] text-[var(--text-muted)] font-medium">
                      Start
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Tactile Arrow Button */}
        <button
          type="button"
          onClick={nextStage}
          aria-label="Next stage"
          className="z-40 w-8 h-10 rounded-xl bg-[var(--bg-elevated)] border-2 border-[var(--border-color)] hover:border-cyan-400 flex items-center justify-center text-cyan-400 shadow-md transition-colors cursor-pointer shrink-0"
          title="Next stage"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Pagination Dot Indicator + Swipe Hint */}
      <div className="flex items-center justify-between flex-wrap gap-1.5 px-1 sm:px-2 text-[10px]">
        <div className="flex items-center gap-1.5">
          {stages.map((st, idx) => {
            const stStatus = chapterStages[st.key];
            const isDone = stStatus === 'done';
            const isInProg = stStatus === 'in_progress';
            const isActive = idx >= activeIndex && idx < activeIndex + visibleCount;

            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setActiveIndex(Math.min(maxIndex, Math.max(0, idx)))}
                className={`transition-all rounded-full cursor-pointer ${
                  isActive
                    ? 'w-4 h-1.5 bg-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                    : isDone
                    ? 'w-1.5 h-1.5 bg-emerald-500'
                    : isInProg
                    ? 'w-1.5 h-1.5 bg-amber-400'
                    : 'w-1.5 h-1.5 bg-[var(--border-color)]'
                }`}
                title={`Jump to ${st.shortLabel}`}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] text-[var(--text-muted)] font-medium truncate max-w-[190px] sm:max-w-none">
            {visibleCount === 1
              ? `${activeIndex + 1}/${stages.length}: ${stages[activeIndex]?.shortLabel} • Swipe ⇄`
              : `${visibleCount} visible of ${stages.length} stages • ⇄ 3D Rotate`}
          </span>
          <button
            type="button"
            onClick={() => setMobileViewMode('grid')}
            className="text-[10px] font-bold text-cyan-400 hover:underline"
          >
            Show Grid
          </button>
        </div>
      </div>
    </div>
  );
};

export const ChaptersView: React.FC<ChaptersViewProps> = ({
  profile,
  selectedSubjectId,
  targetChapterFocus,
  onSelectSubject,
  onUpdateStage,
  onMarkChapterAllDone,
  onUpdateChapterNotes,
  onNavigateToResources,
  onNavigateToPractice,
  onUpdateSelectedSubjects,
  onUpdateProfile,
  onBatchUpdateStages,
  isIncompleteProfile = false,
  onCompleteProfile,
  language = 'en',
}) => {
  const isGuestLocked = isIncompleteProfile || !profile?.id || profile.id === 'guest-preview';
  const triggerCompleteProfile = () => {
    onCompleteProfile?.();
  };
  const [activeSubTab, setActiveSubTab] = useState<'tracker' | 'zones'>('tracker');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed' | 'highYield'>('all');
  const [zoneFilter, setZoneFilter] = useState<'all' | PriorityZone>('all');
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

  const zoneSummary = computeZoneSummary(profile, selectedSubjectId);

  useEffect(() => {
    if (!zoneSummary.hasEnrolledZoneSubjects && zoneFilter !== 'all') {
      setZoneFilter('all');
    }
  }, [zoneSummary.hasEnrolledZoneSubjects, zoneFilter]);

  // Auto-scroll and expand targeted chapter on app-native view transition redirect
  useEffect(() => {
    if (!targetChapterFocus?.chapterId) return;
    setActiveSubTab('tracker');
    setExpandedChapterId(`${targetChapterFocus.subjectId}:${targetChapterFocus.chapterId}`);
    const timer = setTimeout(() => {
      const el = document.getElementById(`chapter-card-${targetChapterFocus.chapterId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [targetChapterFocus?.timestamp]);

  // Dynamic user-customized study references / stages
  const activeStages = getProfileStages(profile);

  const enrolledIds =
    Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0
      ? profile.selectedSubjectIds
      : DEFAULT_SELECTED_SUBJECT_IDS;

  const enrolledSubjectsList = CLASS_10_SUBJECTS.filter((s) => enrolledIds.includes(s.id));

  // If selected subject is not in enrolled list, default to first or 'all'
  const activeSubject = enrolledSubjectsList.find((s) => s.id === selectedSubjectId);

  const visibleSubjects =
    selectedSubjectId === 'all'
      ? enrolledSubjectsList
      : activeSubject
      ? [activeSubject]
      : enrolledSubjectsList;

  // Trigger celebration confetti & gentle beep
  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 75,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#10b981', '#06b6d4', '#6366f1', '#f59e0b', '#ec4899'],
      });
      playGentleStudyChime();
    } catch {
      // ignore
    }
  };

  const cycleStageStatus = (
    subjectId: string,
    chapterId: string,
    stageKey: StageKey,
    current: StageStatus | undefined
  ) => {
    let nextStatus: StageStatus = 'none';
    if (!current || current === 'none') nextStatus = 'in_progress';
    else if (current === 'in_progress') nextStatus = 'done';
    else nextStatus = 'none';

    // Check if this action will complete the chapter (all other stages already done)
    if (nextStatus === 'done') {
      const chProg = profile.progress[subjectId]?.[chapterId]?.stages || {};
      const doneOthers = activeStages.filter(
        (s) => s.key !== stageKey && chProg[s.key] === 'done'
      ).length;
      const isChapterComplete = doneOthers === activeStages.length - 1;
      if (isChapterComplete) {
        triggerCelebration();
      }
    }

    onUpdateStage(subjectId, chapterId, stageKey, nextStatus);
  };

  const handleMarkAll = (subjectId: string, chapterId: string) => {
    triggerCelebration();
    onMarkChapterAllDone(subjectId, chapterId);
  };

  // State for Fast Catch-Up Wizard modal & Quiet Toast feedback
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [quietToast, setQuietToast] = useState<string | null>(null);

  useEffect(() => {
    if (!quietToast) return;
    const timer = setTimeout(() => setQuietToast(null), 4500);
    return () => clearTimeout(timer);
  }, [quietToast]);

  const handleBatchComplete = (updates: { subjectId: string; chapterId: string; stageKey: StageKey }[]) => {
    if (!updates.length) return;

    if (onBatchUpdateStages) {
      onBatchUpdateStages(updates);
    } else {
      // Robust atomic fallback
      const newProgress = JSON.parse(JSON.stringify(profile.progress || {}));
      let pointsGained = 0;
      let chaptersCompletedCount = 0;

      updates.forEach(({ subjectId, chapterId, stageKey }) => {
        if (!newProgress[subjectId]) newProgress[subjectId] = {};
        if (!newProgress[subjectId][chapterId]) {
          newProgress[subjectId][chapterId] = { stages: {}, completed: false };
        }
        if (!newProgress[subjectId][chapterId].stages) {
          newProgress[subjectId][chapterId].stages = {};
        }

        const prevStatus = newProgress[subjectId][chapterId].stages[stageKey];
        if (prevStatus !== 'done') {
          pointsGained += 25;
        }
        newProgress[subjectId][chapterId].stages[stageKey] = 'done';
        newProgress[subjectId][chapterId].lastUpdated = new Date().toISOString();
      });

      const distinctSubjectChapters = Array.from(
        new Set(updates.map((u) => `${u.subjectId}___${u.chapterId}`))
      );

      distinctSubjectChapters.forEach((scKey) => {
        const [sId, cId] = scKey.split('___');
        const stagesState = newProgress[sId]?.[cId]?.stages || {};
        const allDone = activeStages.every((st) => stagesState[st.key] === 'done');
        const wasAllDoneBefore = activeStages.every(
          (st) => profile.progress[sId]?.[cId]?.stages?.[st.key] === 'done'
        );
        if (allDone && !wasAllDoneBefore) {
          if (newProgress[sId][cId]) {
            newProgress[sId][cId].completed = true;
          }
          chaptersCompletedCount += 1;
          pointsGained += 100;
        }
      });

      if (onUpdateProfile) {
        onUpdateProfile(
          updateStreak({
            ...profile,
            progress: newProgress,
            focusPoints: (profile.focusPoints || 0) + pointsGained,
            treesGrown: (profile.treesGrown || 0) + chaptersCompletedCount,
          })
        );
      }
    }

    const distinctSubjectChapters = Array.from(
      new Set(updates.map((u) => `${u.subjectId}___${u.chapterId}`))
    );
    const stageSummary = updates.length === 1 ? '1 stage' : `${updates.length} stages`;
    const chapterSummary =
      distinctSubjectChapters.length === 1 ? '1 chapter' : `${distinctSubjectChapters.length} chapters`;
    setQuietToast(`✓ ${stageSummary} marked complete across ${chapterSummary}!`);

    try {
      playGentleStudyChime();
    } catch {}
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300 min-w-0">
      {/* Non-blocking Quiet Toast Notification for Fast Catch-Up */}
      {quietToast && (
        <div className="keep-dark-surface fixed top-16 right-4 z-50 bg-emerald-950/95 border border-emerald-500/60 text-emerald-200 px-4 py-2.5 rounded-xl shadow-2xl flex items-center justify-between gap-3 text-xs font-bold animate-in slide-in-from-top-2 backdrop-blur-md max-w-sm">
          <div className="flex items-start gap-2 min-w-0">
            <CheckCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="break-words [overflow-wrap:anywhere]">{quietToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuietToast(null)}
            className="text-emerald-400 hover:text-white cursor-pointer ml-1.5 text-sm font-black shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Unified Control Center */}
      <div
        data-guide-target="chapters-controls"
        className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 sm:p-4 shadow-sm space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Title + Subject Dropdown + Fast Catch-Up */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <h1 className="text-base sm:text-xl font-black text-[var(--text-primary)] tracking-tight">
                Chapters &amp; Stage Mastery
              </h1>
              <InfoTooltip
                text="Tap any stage to cycle: Start → Doing (amber) → Done (green ✓). Completing all stages unlocks chapter mastery."
                label="Stage mastery guide"
              />
            </div>

            <div className="relative w-full sm:w-auto sm:min-w-[260px] flex-1 sm:flex-initial min-w-0">
              {activeSubject && (
                <div
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full pointer-events-none"
                  style={{ backgroundColor: activeSubject.color }}
                />
              )}
              <select
                value={selectedSubjectId}
                onChange={(e) => onSelectSubject(e.target.value)}
                aria-label="Select CBSE Subject"
                className={`w-full appearance-none pr-10 py-1.5 sm:py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer transition-colors ${
                  activeSubject ? 'pl-8' : 'pl-3.5'
                }`}
              >
                <option value="all" className="bg-[var(--bg-card)]">
                  All Enrolled Subjects ({enrolledSubjectsList.length} Subjects)
                </option>
                {enrolledSubjectsList.map((sub) => {
                  const allowedCount = (profile.examSyllabus[sub.id] || []).length;
                  const localizedName = getLocalizedSubjectName(sub.id, sub.name, language);
                  const theme = getSubjectColorTheme(sub.id);
                  return (
                    <option key={sub.id} value={sub.id} className="bg-[var(--bg-card)]">
                      {theme.colorEmoji} {localizedName} — (Code {sub.code}) • {allowedCount} Ch
                    </option>
                  );
                })}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>

            {isGuestLocked ? (
              <button
                type="button"
                onClick={triggerCompleteProfile}
                className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Click on me to unlock for free"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Fast Catch-Up</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(true)}
                className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Fast Stage Catch-Up: Batch complete stages across multiple chapters"
              >
                <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Fast Catch-Up</span>
              </button>
            )}
          </div>

          {activeSubTab === 'tracker' && (
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5 pointer-events-none" />
              <AutoGrowPromptInput
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Search chapter name or number..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none transition-colors"
              />
            </div>
          )}
        </div>

        {/* Clean 2-Sub-Tab Switcher + Tracker Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--border-color)]">
          <SubTabs
            ariaLabel="Chapters sub-views"
            activeTab={activeSubTab}
            onChange={setActiveSubTab}
            tabs={[
              { id: 'tracker', label: 'Chapter Tracker', icon: BookOpen },
              {
                id: 'zones',
                label: '90-Day Zones & Catch-Up',
                icon: Zap,
                badge: zoneSummary.hasEnrolledZoneSubjects ? zoneSummary.totalMappedChapters : undefined,
              },
            ]}
          />

          {activeSubTab === 'tracker' && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1 mr-0.5">
                <Filter className="w-3 h-3" /> Filter:
              </span>
              {[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'completed', label: 'Completed' },
                { id: 'highYield', label: 'High-Yield' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterMode(f.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                    filterMode === f.id
                      ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] font-bold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              {zoneFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setZoneFilter('all')}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--accent-primary)] text-[var(--accent-primary)] cursor-pointer"
                  title="Clear active 90-day zone filter"
                >
                  Zone: {PRIORITY_ZONE_META[zoneFilter].shortLabel} ✕
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SUB-TAB 2: 90-Day Priority Zones & Batch Catch-Up */}
      {activeSubTab === 'zones' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    Fast Stage Catch-Up Wizard
                  </h2>
                </div>
                <InfoTooltip
                  text="Mark completed NCERT, notes, or PYQ stages across multiple chapters in seconds."
                  label="Fast catch-up info"
                />
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Already completed earlier chapters offline? Batch-update any study stage across enrolled subjects in one step.
              </p>
              {isGuestLocked ? (
                <button
                  type="button"
                  onClick={triggerCompleteProfile}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Unlock Fast Catch-Up</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Open Fast Catch-Up</span>
                </button>
              )}
            </div>

            {onNavigateToPractice && (
              <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      Subject Practice Launchers
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Jump directly into a 10-MCQ sprint or flashcards for {activeSubject ? activeSubject.name : 'your active subjects'}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateToPractice(
                        'mcq',
                        selectedSubjectId !== 'all' ? selectedSubjectId : undefined
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span>10-MCQ Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateToPractice(
                        'flashcards',
                        selectedSubjectId !== 'all' ? selectedSubjectId : undefined
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span>Flashcards</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {zoneSummary.hasEnrolledZoneSubjects && (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    90-Day Red / Yellow / Green Priority Zones
                  </h2>
                  <InfoTooltip
                    text="Chapters grouped by CBSE board weightage and difficulty across Science, Maths & SST."
                    label="Priority zone info"
                  />
                </div>
                <a
                  href={PRIORITY_ZONE_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Zone Chart PDF</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(['red', 'yellow', 'green'] as PriorityZone[]).map((zKey) => {
                  const meta = PRIORITY_ZONE_META[zKey];
                  const bucket = zoneSummary.buckets[zKey];
                  if (bucket.totalChapters === 0) return null;
                  return (
                    <div
                      key={zKey}
                      className={`rounded-xl p-4 border space-y-3 ${meta.cardSurfaceClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${meta.accentTextClass}`}>
                          {meta.emoji} {meta.label}
                        </span>
                        <span className="text-xs font-mono tabular-nums font-bold text-[var(--text-primary)]">
                          {bucket.completedChapters}/{bucket.totalChapters} ({bucket.percentComplete}%)
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {meta.weightageLabel} — {meta.actionHint}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setZoneFilter(zKey);
                          setActiveSubTab('tracker');
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer transition-colors"
                      >
                        Filter {meta.label} Chapters
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 1: Chapters Listing */}
      {activeSubTab === 'tracker' && (
      <div className="space-y-4 pb-2">
        {visibleSubjects.map((subject) => {
          const allowedIds = profile.examSyllabus[subject.id] || [];
          const subProg = profile.progress[subject.id] || {};
          const displaySubjectName = getLocalizedSubjectName(subject.id, subject.name, language);

          let totalStagesSubject = 0;
          let doneStagesSubject = 0;

          subject.groups.forEach((g) => {
            g.chapters.forEach((ch) => {
              if (allowedIds.includes(ch.id)) {
                totalStagesSubject += activeStages.length;
                const cProg = subProg[ch.id]?.stages || {};
                activeStages.forEach((st) => {
                  if (cProg[st.key] === 'done') doneStagesSubject++;
                });
              }
            });
          });

          const subjectPercent =
            totalStagesSubject > 0 ? Math.round((doneStagesSubject / totalStagesSubject) * 100) : 0;

          return (
            <div key={subject.id} className="space-y-3">
              {/* Subject Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
                  <span
                    className="w-3.5 h-3.5 rounded-md inline-block shadow-sm shrink-0"
                    style={{ backgroundColor: subject.color }}
                  />
                  <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                    {displaySubjectName}
                  </h2>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                    Code {subject.code}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    • {allowedIds.length} Chapters
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-color)]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${subjectPercent}%`,
                        backgroundColor: subject.color,
                      }}
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                    {subjectPercent}%
                  </span>
                </div>
              </div>

              {/* Subject Groups & Chapter Cards */}
              {subject.groups.map((group) => {
                const filteredChapters = group.chapters.filter((ch) => {
                  if (!allowedIds.includes(ch.id)) return false;

                  const localizedCh = getLocalizedChapterName(
                    ch.id,
                    ch.name,
                    language,
                    subject.id
                  );

                  if (searchQuery.trim() !== '') {
                    const q = searchQuery.toLowerCase();
                    const matchName =
                      ch.name.toLowerCase().includes(q) ||
                      localizedCh.toLowerCase().includes(q);
                    const matchNo = String(ch.no).includes(q);
                    if (!matchName && !matchNo) return false;
                  }

                  const chProg = subProg[ch.id];
                  const doneCount = activeStages.filter(
                    (s) => chProg?.stages?.[s.key] === 'done'
                  ).length;
                  const isCompleted = doneCount === activeStages.length;

                  if (filterMode === 'completed' && !isCompleted) return false;
                  if (filterMode === 'pending' && isCompleted) return false;
                  if (filterMode === 'highYield' && !ch.highYield) return false;
                  const chZone = ch.priorityZone || getChapterPriorityZone(ch.id);
                  if (zoneFilter !== 'all' && chZone !== zoneFilter) return false;

                  return true;
                });

                if (filteredChapters.length === 0) return null;

                return (
                  <div key={group.id} className="space-y-2.5">
                    {group.name && (
                      <div className="text-[11px] font-black uppercase tracking-wider text-[var(--text-secondary)] px-2 pt-0.5 flex items-center gap-1.5">
                        <BookOpen className="w-3 h-3 text-[var(--accent-primary)]" />
                        <span>{getLocalizedGroupName(group.id, group.name, language, subject.id)}</span>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {filteredChapters.map((chapter) => {
                        const chProg = subProg[chapter.id] || {
                          completed: false,
                          stages: {} as any,
                          notes: '',
                        };
                        const doneStages = activeStages.filter(
                          (s) => chProg.stages?.[s.key] === 'done'
                        ).length;
                        const inProgStages = activeStages.filter(
                          (s) => chProg.stages?.[s.key] === 'in_progress'
                        ).length;
                        const percent = Math.round((doneStages / activeStages.length) * 100);
                        const isAllDone = doneStages === activeStages.length;
                        const isExpanded = expandedChapterId === `${subject.id}:${chapter.id}`;
                        const isTargetedChapter = targetChapterFocus?.chapterId === chapter.id;

                        return (
                          <div
                            key={chapter.id}
                            id={`chapter-card-${chapter.id}`}
                            className={`rounded-2xl bg-[var(--bg-card)] border transition-colors overflow-hidden shadow-sm ${
                              isTargetedChapter
                                ? 'chapter-targeted-highlight border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
                                : isAllDone
                                ? 'border-emerald-500/55 hover:border-emerald-400/75'
                                : inProgStages > 0
                                ? 'border-amber-400/55 hover:border-amber-400/75'
                                : 'border-[var(--border-color)] hover:border-[var(--accent-primary)]/45'
                            }`}
                          >
                            {/* Card Content: Header & Adaptive Stages Presentation */}
                            <div className="p-2.5 sm:p-4 space-y-2 sm:space-y-3">
                              {/* Chapter Info & Action Header */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                                {/* Chapter Identity */}
                                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                                  <div
                                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-mono font-bold text-[11px] sm:text-xs shrink-0 border transition-colors ${
                                      isTargetedChapter
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)]'
                                        : isAllDone
                                        ? 'bg-[var(--bg-elevated)] text-emerald-400 border-emerald-500/40'
                                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-color)]'
                                    }`}
                                  >
                                    {isAllDone ? '✓' : `C${chapter.no}`}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] break-words leading-snug tracking-tight">
                                        {getLocalizedChapterPrefix(language)} {chapter.no}:{' '}
                                        {getLocalizedChapterName(
                                          chapter.id,
                                          chapter.name,
                                          language,
                                          subject.id
                                        )}
                                      </h3>
                                      {isTargetedChapter && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--accent-primary)] text-[var(--text-inverse)] shrink-0">
                                          Target Focus
                                        </span>
                                      )}
                                      {(() => {
                                        const chZone =
                                          chapter.priorityZone || getChapterPriorityZone(chapter.id);
                                        if (chZone) {
                                          const meta = PRIORITY_ZONE_META[chZone];
                                          return (
                                            <span
                                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${meta.badgeClass}`}
                                              title={`${meta.label}: ${meta.weightageLabel} — ${meta.actionHint}`}
                                            >
                                              {meta.emoji} {meta.shortLabel}
                                            </span>
                                          );
                                        }
                                        if (chapter.highYield) {
                                          return (
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-rose-400 border border-rose-500/30 shrink-0">
                                              High-Yield
                                            </span>
                                          );
                                        }
                                        return null;
                                      })()}
                                      {chapter.pyqCount && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-color)] shrink-0">
                                          {chapter.pyqCount} PYQs
                                        </span>
                                      )}
                                      {chapter.cbqCount && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-color)] shrink-0">
                                          {chapter.cbqCount} CBQs
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-secondary)] mt-0.5 sm:mt-1 flex-wrap">
                                      <span>
                                        <strong className="text-[var(--text-primary)] font-bold">{doneStages}</strong>
                                        /{activeStages.length} Stages Done
                                      </span>
                                      {inProgStages > 0 && (
                                        <span className="text-amber-400 font-semibold flex items-center gap-1">
                                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                                          {inProgStages} In Progress
                                        </span>
                                      )}
                                      <span className="font-mono text-[var(--accent-primary)] font-bold">
                                        • {percent}%
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Header Action Controls */}
                                <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0 flex-wrap justify-start sm:justify-end">
                                  {onNavigateToResources && (
                                    <button
                                      type="button"
                                      onClick={() => onNavigateToResources(subject.id, 'all', chapter.name)}
                                      title={`Browse free Notes, PYQs & MCQs for ${chapter.name}`}
                                      className="h-7 sm:h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] border border-[var(--border-color)] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                    >
                                      <span>Resources</span>
                                      <ExternalLink className="w-3 h-3 text-[var(--accent-primary)]" />
                                    </button>
                                  )}

                                  {onNavigateToPractice && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => onNavigateToPractice('mcq', subject.id, chapter.id)}
                                        title={`Practice 10 chapter-locked MCQs for ${chapter.name}`}
                                        className="h-7 sm:h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] border border-[var(--border-color)] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                      >
                                        <CheckSquare className="w-3 h-3 text-[var(--accent-primary)]" />
                                        <span>Quiz</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onNavigateToPractice('flashcards', subject.id, chapter.id)}
                                        title={`Revise flashcards for ${subject.name}`}
                                        className="h-7 sm:h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] border border-[var(--border-color)] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                      >
                                        <Layers className="w-3 h-3 text-[var(--accent-primary)]" />
                                        <span>Cards</span>
                                      </button>
                                    </>
                                  )}

                                  {isGuestLocked ? (
                                    <button
                                      type="button"
                                      onClick={triggerCompleteProfile}
                                      title="Click on me to unlock for free"
                                      className="h-7 sm:h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                                    >
                                      <Lock className="w-3 h-3 text-[var(--accent-primary)]" />
                                      <span>Notes &amp; Done</span>
                                    </button>
                                  ) : (
                                    <>
                                      {!isAllDone && (
                                        <button
                                          type="button"
                                          onClick={() => handleMarkAll(subject.id, chapter.id)}
                                          title={`Mark all ${activeStages.length} stages as Completed (Celebration!)`}
                                          className="h-7 sm:h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-emerald-500 text-emerald-400 border border-emerald-500/35 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                        >
                                          <CheckCheck className="w-3.5 h-3.5" />
                                          <span>Mark All Done</span>
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedChapterId(
                                            isExpanded ? null : `${subject.id}:${chapter.id}`
                                          )
                                        }
                                        className={`h-7 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl flex items-center gap-1.5 border text-[11px] sm:text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                                          chProg.notes && chProg.notes.trim() !== ''
                                            ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                                            : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                        }`}
                                        title={
                                          chProg.notes && chProg.notes.trim() !== ''
                                            ? 'View/Edit Chapter Notes (Has Notes)'
                                            : 'Add Chapter Notes'
                                        }
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Notes</span>
                                        {isExpanded ? (
                                          <ChevronUp className="w-3 h-3" />
                                        ) : (
                                          <ChevronDown className="w-3 h-3" />
                                        )}
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Adaptive 3D Rotating Stage Deck — Chained & Locked until profile setup completed */}
                              {isGuestLocked ? (
                                <LockedFeatureOverlay
                                  variant="compact"
                                  featureLabel="Stage Mastery"
                                  onCompleteProfile={triggerCompleteProfile}
                                >
                                  <AdaptiveStage3DDeck
                                    stages={activeStages}
                                    chapterStages={chProg.stages}
                                    targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                    onCycleStage={() => {}}
                                  />
                                </LockedFeatureOverlay>
                              ) : (
                                <AdaptiveStage3DDeck
                                  stages={activeStages}
                                  chapterStages={chProg.stages}
                                  targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                  onCycleStage={(stKey, stStatus) =>
                                    cycleStageStatus(subject.id, chapter.id, stKey, stStatus)
                                  }
                                />
                              )}
                            </div>

                            {/* Expandable Chapter Notes Drawer */}
                            {!isGuestLocked && isExpanded && (
                              <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/40 space-y-2 animate-in fade-in">
                                <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                                  <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                                  <span>Revision Notes</span>
                                </label>
                                <textarea
                                  rows={2}
                                  value={chProg.notes || ''}
                                  onChange={(e) =>
                                    onUpdateChapterNotes(subject.id, chapter.id, e.target.value)
                                  }
                                  placeholder="Key formulas, NCERT pages, or doubts..."
                                  className="w-full p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      )}

      {/* Fast Catch-Up Multi-Chapter Batch Wizard Modal */}
      {isBatchModalOpen && (
        <BatchCatchUpWizardModal
          isOpen={isBatchModalOpen}
          onClose={() => setIsBatchModalOpen(false)}
          activeSubject={activeSubject}
          enrolledSubjects={enrolledSubjectsList}
          onSelectSubject={onSelectSubject}
          profile={profile}
          language={language}
          onApplyBatch={handleBatchComplete}
        />
      )}
    </div>
  );
};
