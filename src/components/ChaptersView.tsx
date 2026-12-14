import React, { useState, useEffect, useRef } from 'react';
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
  Search,
  CheckCheck,
  Check,
  FileText,
  Layers,
  BookOpen,
  SlidersHorizontal,
  Zap,
  Lock,
  ExternalLink,
  X,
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

interface SubjectDropdownPickerProps {
  selectedSubjectId: string;
  enrolledSubjectsList: typeof CLASS_10_SUBJECTS;
  activeSubject: (typeof CLASS_10_SUBJECTS)[number] | undefined;
  profile: Profile;
  language: LanguageMode;
  onSelectSubject: (id: string) => void;
  onBeforeOpen?: () => void;
  variant?: 'mobile' | 'desktop';
}

const SubjectDropdownPicker: React.FC<SubjectDropdownPickerProps> = ({
  selectedSubjectId,
  enrolledSubjectsList,
  activeSubject,
  profile,
  language,
  onSelectSubject,
  onBeforeOpen,
  variant = 'mobile',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const activeLabel = activeSubject
    ? getLocalizedSubjectName(activeSubject.id, activeSubject.name, language)
    : variant === 'desktop'
    ? `All Enrolled Subjects (${enrolledSubjectsList.length})`
    : `All Subjects (${enrolledSubjectsList.length})`;

  const activeChapterCount = activeSubject
    ? (profile.examSyllabus[activeSubject.id] || []).length
    : null;

  return (
    <div
      ref={menuRef}
      className={`relative ${variant === 'mobile' ? 'flex-1 min-w-0' : 'min-w-[235px] max-w-[300px]'}`}
    >
      <button
        type="button"
        onClick={() => {
          if (!isOpen) onBeforeOpen?.();
          setIsOpen((prev) => !prev);
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Select CBSE Subject"
        className={`w-full min-w-0 flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] border transition-colors cursor-pointer text-left ${
          isOpen
            ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/35'
            : 'border-blue-500/60 hover:border-[var(--accent-primary)]'
        } ${variant === 'mobile' ? 'h-11 px-3 text-xs sm:text-sm' : 'h-9 px-3 text-xs sm:text-sm'}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {activeSubject ? (
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: activeSubject.color }}
            />
          ) : (
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
          )}
          <span className="font-bold text-[var(--text-primary)] truncate">{activeLabel}</span>
          {activeChapterCount !== null && (
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0 hidden sm:inline">
              · {activeChapterCount} Ch
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[var(--accent-primary)]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="CBSE Subjects"
          className="absolute left-0 mt-1.5 w-full min-w-[240px] max-w-[calc(100vw-1.5rem)] max-h-[60dvh] overflow-y-auto rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl shadow-black/25 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] mb-1 flex items-center justify-between">
            <span>Select Subject</span>
            <span>{enrolledSubjectsList.length} Enrolled</span>
          </div>

          <button
            type="button"
            role="option"
            aria-selected={selectedSubjectId === 'all'}
            onClick={() => {
              onSelectSubject('all');
              setIsOpen(false);
            }}
            className={`w-full min-h-[38px] sm:min-h-[34px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
              selectedSubjectId === 'all'
                ? 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-[var(--accent-primary)] font-bold'
                : 'text-[var(--text-primary)] font-medium hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
              <span className="truncate">All Enrolled Subjects</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {enrolledSubjectsList.length} Sub
              </span>
              {selectedSubjectId === 'all' && <Check className="w-3.5 h-3.5 shrink-0" />}
            </div>
          </button>

          {enrolledSubjectsList.map((sub) => {
            const allowedCount = (profile.examSyllabus[sub.id] || []).length;
            const localizedName = getLocalizedSubjectName(sub.id, sub.name, language);
            const isSelected = selectedSubjectId === sub.id;

            return (
              <button
                key={sub.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectSubject(sub.id);
                  setIsOpen(false);
                }}
                className={`w-full min-h-[38px] sm:min-h-[34px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-[var(--accent-primary)] font-bold'
                    : 'text-[var(--text-primary)] font-medium hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span className="truncate text-left">{localizedName}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                    {allowedCount} Ch
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ChapterStageGridProps {
  stages: ReturnType<typeof getProfileStages>;
  chapterStages: Record<string, StageStatus> | undefined;
  targetStageKey?: string;
  singleRow?: boolean;
  onCycleStage: (stageKey: StageKey, currentStatus: StageStatus | undefined) => void;
}

const ChapterStageGrid: React.FC<ChapterStageGridProps> = ({
  stages,
  chapterStages = {},
  targetStageKey,
  singleRow = false,
  onCycleStage,
}) => {
  return (
    <div
      className={singleRow ? 'grid gap-2 w-full' : 'grid grid-cols-2 sm:grid-cols-3 gap-2 w-full'}
      style={
        singleRow
          ? { gridTemplateColumns: `repeat(${Math.max(1, stages.length)}, minmax(0, 1fr))` }
          : undefined
      }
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
            className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl flex items-center justify-between gap-1.5 border text-xs font-bold transition-colors cursor-pointer select-none bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] w-full min-w-0 ${
              isTargeted
                ? 'ring-2 ring-cyan-400 border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.35)] stage-targeted-beacon'
                : isDone
                ? 'border-2 border-emerald-500 text-emerald-300'
                : isInProgress
                ? 'text-amber-300 animate-border-blink-only'
                : 'border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
            }`}
            title={`Tap to cycle stage: ${st.label}${isTargeted ? ' (Today Target)' : ''}`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="text-sm shrink-0" aria-hidden="true">
                {st.emoji || '📖'}
              </span>
              <span className="text-xs font-bold leading-tight truncate text-left">
                {st.shortLabel}
              </span>
            </div>
            <span className="shrink-0">
              {isTargeted && !isDone ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-400 text-slate-950 font-black animate-pulse whitespace-nowrap">
                  Target
                </span>
              ) : isDone ? (
                <span
                  aria-label="Done"
                  className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[11px] font-black"
                >
                  ✓
                </span>
              ) : isInProgress ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400 text-slate-950 font-black whitespace-nowrap">
                  Doing
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] font-medium whitespace-nowrap">
                  Start
                </span>
              )}
            </span>
          </button>
        );
      })}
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

  // Mobile icon-triggered panels (revealed only on user tap)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.max(320, Math.min(window.innerWidth - 24, 1232)) : 390
  );

  const zoneSummary = computeZoneSummary(profile, selectedSubjectId);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!zoneSummary.hasEnrolledZoneSubjects && zoneFilter !== 'all') {
      setZoneFilter('all');
    }
  }, [zoneSummary.hasEnrolledZoneSubjects, zoneFilter]);

  useEffect(() => {
    if (mobileSearchOpen) {
      const t = window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [mobileSearchOpen]);

  // Auto-scroll and expand targeted chapter on app-native redirect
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
  }, [targetChapterFocus?.timestamp, targetChapterFocus?.chapterId, targetChapterFocus?.subjectId]);

  const activeStages = getProfileStages(profile);
  const requiredSingleRowWidth =
    activeStages.length * 142 + Math.max(0, activeStages.length - 1) * 8 + 32;
  const stagesFitInOneRow = containerWidth >= requiredSingleRowWidth;
  const showInlineCardActions = containerWidth >= 740;

  const enrolledIds =
    Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0
      ? profile.selectedSubjectIds
      : DEFAULT_SELECTED_SUBJECT_IDS;

  const enrolledSubjectsList = CLASS_10_SUBJECTS.filter((s) => enrolledIds.includes(s.id));
  const activeSubject = enrolledSubjectsList.find((s) => s.id === selectedSubjectId);

  const visibleSubjects =
    selectedSubjectId === 'all'
      ? enrolledSubjectsList
      : activeSubject
      ? [activeSubject]
      : enrolledSubjectsList;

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

    if (nextStatus === 'done') {
      const chProg = profile.progress[subjectId]?.[chapterId]?.stages || {};
      const doneOthers = activeStages.filter(
        (s) => s.key !== stageKey && chProg[s.key] === 'done'
      ).length;
      if (doneOthers === activeStages.length - 1) {
        triggerCelebration();
      }
    }

    onUpdateStage(subjectId, chapterId, stageKey, nextStatus);
  };

  const handleMarkAll = (subjectId: string, chapterId: string) => {
    triggerCelebration();
    onMarkChapterAllDone(subjectId, chapterId);
  };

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

  const hasActiveSearch = searchQuery.trim() !== '';
  const hasActiveFilter =
    filterMode !== 'all' || zoneFilter !== 'all' || activeSubTab === 'zones';

  const clearAllFilters = () => {
    setSearchQuery('');
    setFilterMode('all');
    setZoneFilter('all');
  };

  const filterOptions: { id: 'all' | 'pending' | 'completed' | 'highYield'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'completed', label: 'Completed' },
    { id: 'highYield', label: 'High-Yield' },
  ];

  let renderedAnyChapter = false;

  return (
    <div ref={containerRef} className="space-y-3 sm:space-y-4 animate-in fade-in duration-300 min-w-0">
      {/* Non-blocking Quiet Toast Notification for Fast Catch-Up */}
      {quietToast && (
        <div className="keep-dark-surface fixed top-16 left-3 right-3 sm:left-auto sm:right-4 z-50 bg-emerald-950/95 border border-emerald-500/70 text-emerald-200 px-4 py-2.5 rounded-xl shadow-2xl flex items-center justify-between gap-3 text-xs font-bold animate-in slide-in-from-top-2 backdrop-blur-md max-w-[calc(100vw-1.5rem)] sm:max-w-sm">
          <div className="flex items-start gap-2 min-w-0">
            <CheckCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="break-words [overflow-wrap:anywhere]">{quietToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuietToast(null)}
            aria-label="Dismiss notification"
            className="text-emerald-400 hover:text-white cursor-pointer ml-1.5 text-sm font-black shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Unified Responsive Control Center */}
      <div
        data-guide-target="chapters-controls"
        className="relative z-30 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-2.5 sm:p-4 shadow-sm space-y-2.5"
      >
        {/* MOBILE / SMALL SCREEN HEADER (< lg): Custom Subject Picker + Search Icon + Filter Icon */}
        <div className="flex lg:hidden items-center gap-2 min-w-0">
          <SubjectDropdownPicker
            selectedSubjectId={selectedSubjectId}
            enrolledSubjectsList={enrolledSubjectsList}
            activeSubject={activeSubject}
            profile={profile}
            language={language}
            onSelectSubject={onSelectSubject}
            onBeforeOpen={() => {
              setMobileSearchOpen(false);
              setMobileFilterOpen(false);
            }}
            variant="mobile"
          />

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileFilterOpen(false);
            }}
            aria-label="Toggle chapter search"
            aria-expanded={mobileSearchOpen}
            className={`relative w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              mobileSearchOpen || hasActiveSearch
                ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60'
            }`}
          >
            <Search className="w-4 h-4" />
            {hasActiveSearch && !mobileSearchOpen && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--accent-primary)]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileFilterOpen((prev) => !prev);
              setMobileSearchOpen(false);
            }}
            aria-label="Toggle chapter filters and zones"
            aria-expanded={mobileFilterOpen}
            className={`relative w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              mobileFilterOpen || hasActiveFilter
                ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {hasActiveFilter && !mobileFilterOpen && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--accent-primary)]"
              />
            )}
          </button>
        </div>

        {/* MOBILE EXPANDABLE SEARCH DRAWER */}
        {mobileSearchOpen && (
          <div className="lg:hidden pt-1 animate-in fade-in duration-150">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeSubTab !== 'tracker') setActiveSubTab('tracker');
                }}
                placeholder="Search chapter name or number..."
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/55 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none transition-colors"
              />
              {hasActiveSearch && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* MOBILE EXPANDABLE FILTER & ZONES TRAY */}
        {mobileFilterOpen && (
          <div className="lg:hidden pt-2 border-t border-[var(--border-color)] space-y-2.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2">
              <SubTabs
                ariaLabel="Chapters sub-views"
                activeTab={activeSubTab}
                onChange={(tab) => {
                  setActiveSubTab(tab);
                  if (tab === 'zones') setMobileFilterOpen(false);
                }}
                className="flex-1"
                tabs={[
                  { id: 'tracker', label: 'Tracker', icon: BookOpen },
                  {
                    id: 'zones',
                    label: 'Zones & Catch-Up',
                    icon: Zap,
                    badge: zoneSummary.hasEnrolledZoneSubjects ? zoneSummary.totalMappedChapters : undefined,
                  },
                ]}
              />
            </div>

            {activeSubTab === 'tracker' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {filterOptions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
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
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] border border-rose-500/75 text-rose-400 cursor-pointer whitespace-nowrap"
                  >
                    {PRIORITY_ZONE_META[zoneFilter].shortLabel} ✕
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              {isGuestLocked ? (
                <button
                  type="button"
                  onClick={triggerCompleteProfile}
                  className="min-h-[40px] flex-1 px-3 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Fast Catch-Up</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterOpen(false);
                    setIsBatchModalOpen(true);
                  }}
                  className="min-h-[40px] flex-1 px-3 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-blue-500/70 text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Fast Catch-Up</span>
                </button>
              )}

              {(hasActiveSearch || filterMode !== 'all' || zoneFilter !== 'all') && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        {/* DESKTOP HEADER (>= lg): Full inline control toolbar */}
        <div className="hidden lg:block space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <h1 className="text-xl font-black text-[var(--text-primary)] tracking-tight whitespace-nowrap">
                  Chapters &amp; Stage Mastery
                </h1>
                <InfoTooltip
                  text="Tap any stage to cycle: Start → Doing (amber) → Done (green ✓). Completing all stages unlocks chapter mastery."
                  label="Stage mastery guide"
                />
              </div>

              <SubjectDropdownPicker
                selectedSubjectId={selectedSubjectId}
                enrolledSubjectsList={enrolledSubjectsList}
                activeSubject={activeSubject}
                profile={profile}
                language={language}
                onSelectSubject={onSelectSubject}
                variant="desktop"
              />

              {isGuestLocked ? (
                <button
                  type="button"
                  onClick={triggerCompleteProfile}
                  className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Click on me to unlock for free"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Fast Catch-Up</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(true)}
                  className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-blue-500/70 text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Fast Stage Catch-Up: Batch complete stages across multiple chapters"
                >
                  <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Fast Catch-Up</span>
                </button>
              )}
            </div>

            {activeSubTab === 'tracker' && (
              <div className="relative w-72 shrink-0">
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

          <div className="flex items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--border-color)]">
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
                {filterOptions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                      filterMode === f.id
                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] font-bold'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-blue-500/50 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                {zoneFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setZoneFilter('all')}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] border border-rose-500/75 text-rose-400 cursor-pointer whitespace-nowrap"
                    title="Clear active 90-day zone filter"
                  >
                    Zone: {PRIORITY_ZONE_META[zoneFilter].shortLabel} ✕
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SUB-TAB 2: 90-Day Priority Zones & Batch Catch-Up */}
      {activeSubTab === 'zones' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex lg:hidden">
            <button
              type="button"
              onClick={() => setActiveSubTab('tracker')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Back to Chapter Tracker</span>
            </button>
          </div>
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
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Unlock Fast Catch-Up</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(true)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent-primary)] border border-blue-400/75 hover:opacity-90 text-[var(--text-inverse)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Open Fast Catch-Up</span>
              </button>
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
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--accent-primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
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
                        className="w-full min-h-[42px] py-2 px-3 rounded-lg bg-[var(--bg-card)] border border-blue-500/60 hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer transition-colors"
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

            const subjectGroupCards = subject.groups
              .map((group) => {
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
                renderedAnyChapter = true;

                return (
                  <div key={group.id} className="space-y-2">
                    {group.name && (
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1 pt-0.5 flex items-center gap-1.5">
                        <BookOpen className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                        <span className="truncate">
                          {getLocalizedGroupName(group.id, group.name, language, subject.id)}
                        </span>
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
                        const cardKey = `${subject.id}:${chapter.id}`;
                        const isExpanded = expandedChapterId === cardKey;
                        const isTargetedChapter = targetChapterFocus?.chapterId === chapter.id;
                        const chZone = chapter.priorityZone || getChapterPriorityZone(chapter.id);
                        const zoneMeta = chZone ? PRIORITY_ZONE_META[chZone] : null;
                        const hasNotes = Boolean(chProg.notes && chProg.notes.trim() !== '');

                        return (
                          <div
                            key={chapter.id}
                            id={`chapter-card-${chapter.id}`}
                            className={`rounded-2xl bg-[var(--bg-card)] border transition-colors overflow-hidden shadow-sm ${
                              isTargetedChapter
                                ? 'chapter-targeted-highlight border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
                                : isAllDone
                                ? 'border-emerald-500/50 hover:border-emerald-400/75'
                                : inProgStages > 0
                                ? 'border-amber-400/50 hover:border-amber-400/75'
                                : 'border-[var(--border-color)] hover:border-[var(--accent-primary)]/45'
                            }`}
                          >
                            {/* Clean Chapter Card Header (Click anywhere on mobile/tablet to expand stages & actions) */}
                            <div className="p-3 sm:p-4">
                              <div className="flex items-center justify-between gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => setExpandedChapterId(isExpanded ? null : cardKey)}
                                  aria-expanded={isExpanded}
                                  className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                                >
                                  <div
                                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-mono tabular-nums font-bold text-xs shrink-0 border transition-colors ${
                                      isTargetedChapter
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)]'
                                        : isAllDone
                                        ? 'bg-[var(--bg-elevated)] text-emerald-400 border-emerald-500/45'
                                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-color)]'
                                    }`}
                                  >
                                    {isAllDone ? '✓' : `C${chapter.no}`}
                                  </div>

                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug break-words group-hover:text-[var(--accent-primary)] transition-colors">
                                        {getLocalizedChapterPrefix(language)} {chapter.no}:{' '}
                                        {getLocalizedChapterName(
                                          chapter.id,
                                          chapter.name,
                                          language,
                                          subject.id
                                        )}
                                      </h3>
                                      {isTargetedChapter && (
                                        <span className="text-[10px] font-bold text-[var(--accent-primary)] shrink-0">
                                          · Target
                                        </span>
                                      )}
                                    </div>

                                    {/* Unboxed Typographic Metadata (No Pill Clutter) */}
                                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] flex-wrap">
                                      <span className="font-mono tabular-nums">
                                        <strong className="text-[var(--text-primary)]">{doneStages}</strong>
                                        /{activeStages.length} Stages
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums font-bold text-[var(--accent-primary)]">
                                        {percent}%
                                      </span>
                                      {inProgStages > 0 && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-amber-400 font-semibold">
                                            {inProgStages} Doing
                                          </span>
                                        </>
                                      )}
                                      {zoneMeta && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className={`font-semibold ${zoneMeta.accentTextClass}`}>
                                            {zoneMeta.emoji} {zoneMeta.shortLabel}
                                          </span>
                                        </>
                                      )}
                                      {!zoneMeta && chapter.highYield && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-semibold text-rose-400">High-Yield</span>
                                        </>
                                      )}
                                      {chapter.pyqCount ? (
                                        <span className="hidden sm:inline text-[var(--text-muted)] font-mono tabular-nums">
                                          · {chapter.pyqCount} PYQs
                                        </span>
                                      ) : null}
                                      {chapter.cbqCount ? (
                                        <span className="hidden sm:inline text-[var(--text-muted)] font-mono tabular-nums">
                                          · {chapter.cbqCount} CBQs
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </button>

                                {/* Right Side: Wide quick actions + Compact Expand Indicator */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {showInlineCardActions ? (
                                    <div className="flex items-center gap-1.5">
                                      {onNavigateToResources && (
                                        <button
                                          type="button"
                                          onClick={() => onNavigateToResources(subject.id, 'all', chapter.name)}
                                          title={`Browse free Notes & PYQs for ${chapter.name}`}
                                          className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-cyan-400 text-[var(--text-primary)] border border-cyan-500/65 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                        >
                                          <span>Resources</span>
                                          <ExternalLink className="w-3 h-3 text-cyan-400" />
                                        </button>
                                      )}

                                      {isGuestLocked ? (
                                        <button
                                          type="button"
                                          onClick={triggerCompleteProfile}
                                          className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                                        >
                                          <Lock className="w-3 h-3 text-[var(--accent-primary)]" />
                                          <span>Unlock</span>
                                        </button>
                                      ) : (
                                        <>
                                          {!isAllDone && (
                                            <button
                                              type="button"
                                              onClick={() => handleMarkAll(subject.id, chapter.id)}
                                              className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:border-emerald-400 text-emerald-400 border border-emerald-500/75 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                            >
                                              <CheckCheck className="w-3.5 h-3.5" />
                                              <span>Mark All Done</span>
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => setExpandedChapterId(isExpanded ? null : cardKey)}
                                            aria-expanded={isExpanded}
                                            className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 border text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                              hasNotes
                                                ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]/70 text-[var(--accent-primary)]'
                                                : 'bg-[var(--bg-elevated)] border-amber-500/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                            }`}
                                          >
                                            <FileText className="w-3.5 h-3.5" />
                                            <span>{stagesFitInOneRow ? 'Notes' : 'Stages & Notes'}</span>
                                            {isExpanded ? (
                                              <ChevronUp className="w-3 h-3" />
                                            ) : (
                                              <ChevronDown className="w-3 h-3" />
                                            )}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  ) : (
                                    /* Small Screen Expand Toggle */
                                    <button
                                      type="button"
                                      onClick={() => setExpandedChapterId(isExpanded ? null : cardKey)}
                                      aria-label={isExpanded ? 'Collapse chapter details' : 'Expand chapter details'}
                                      aria-expanded={isExpanded}
                                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                                    >
                                      {hasNotes && (
                                        <FileText
                                          aria-label="Has notes"
                                          className="w-3.5 h-3.5 text-[var(--accent-primary)] mr-1"
                                        />
                                      )}
                                      {isExpanded ? (
                                        <ChevronUp className="w-4 h-4" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* WHEN ALL STAGES FIT IN ONE SINGLE ROW: Directly show them inline without a dropdown */}
                              {stagesFitInOneRow && (
                                <div className="pt-3 mt-3 border-t border-[var(--border-color)]">
                                  {isGuestLocked ? (
                                    <LockedFeatureOverlay
                                      variant="compact"
                                      featureLabel="Stage Mastery"
                                      onCompleteProfile={triggerCompleteProfile}
                                    >
                                      <ChapterStageGrid
                                        stages={activeStages}
                                        chapterStages={chProg.stages}
                                        targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                        singleRow
                                        onCycleStage={() => {}}
                                      />
                                    </LockedFeatureOverlay>
                                  ) : (
                                    <ChapterStageGrid
                                      stages={activeStages}
                                      chapterStages={chProg.stages}
                                      targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                      singleRow
                                      onCycleStage={(stKey, stStatus) =>
                                        cycleStageStatus(subject.id, chapter.id, stKey, stStatus)
                                      }
                                    />
                                  )}
                                </div>
                              )}
                            </div>

                            {/* EXPANDED DRAWER: Shows stages & actions inside dropdown when they don't fit in 1 row, plus Revision Notes */}
                            {isExpanded && (
                              <div className="px-3 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/35 space-y-3 animate-in fade-in duration-150">
                                {!stagesFitInOneRow && (
                                  <div className="space-y-3">
                                    {isGuestLocked ? (
                                      <LockedFeatureOverlay
                                        variant="compact"
                                        featureLabel="Stage Mastery"
                                        onCompleteProfile={triggerCompleteProfile}
                                      >
                                        <ChapterStageGrid
                                          stages={activeStages}
                                          chapterStages={chProg.stages}
                                          targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                          onCycleStage={() => {}}
                                        />
                                      </LockedFeatureOverlay>
                                    ) : (
                                      <ChapterStageGrid
                                        stages={activeStages}
                                        chapterStages={chProg.stages}
                                        targetStageKey={isTargetedChapter ? targetChapterFocus?.stageKey : undefined}
                                        onCycleStage={(stKey, stStatus) =>
                                          cycleStageStatus(subject.id, chapter.id, stKey, stStatus)
                                        }
                                      />
                                    )}
                                  </div>
                                )}

                                {!showInlineCardActions && (
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {!isGuestLocked && !isAllDone && (
                                      <button
                                        type="button"
                                        onClick={() => handleMarkAll(subject.id, chapter.id)}
                                        className="min-h-[42px] flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] hover:border-emerald-400 text-emerald-400 border border-emerald-500/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        <CheckCheck className="w-4 h-4 shrink-0" />
                                        <span>Mark All Done</span>
                                      </button>
                                    )}

                                    {onNavigateToResources && (
                                      <button
                                        type="button"
                                        onClick={() => onNavigateToResources(subject.id, 'all', chapter.name)}
                                        className="min-h-[42px] flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] hover:border-cyan-400 text-[var(--text-primary)] border border-cyan-500/60 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        <span>Resources</span>
                                        <ExternalLink className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                      </button>
                                    )}

                                    {isGuestLocked && (
                                      <button
                                        type="button"
                                        onClick={triggerCompleteProfile}
                                        className="min-h-[42px] flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-blue-500/65 text-[var(--text-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                      >
                                        <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                                        <span>Unlock Notes</span>
                                      </button>
                                    )}
                                  </div>
                                )}

                                {/* Revision Notes Input */}
                                {!isGuestLocked && (
                                  <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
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
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
              .filter(Boolean);

            if (subjectGroupCards.length === 0) return null;

            return (
              <div key={subject.id} className="space-y-2.5">
                {/* Clean Single-Line Subject Header */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm inline-block shrink-0"
                      style={{ backgroundColor: subject.color }}
                    />
                    <h2 className="text-sm sm:text-base font-black text-[var(--text-primary)] truncate">
                      {displaySubjectName}
                    </h2>
                    <span className="text-xs text-[var(--text-muted)] whitespace-nowrap hidden sm:inline">
                      · Code {subject.code} · {allowedIds.length} Ch
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-16 sm:w-24 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-color)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${subjectPercent}%`,
                          backgroundColor: subject.color,
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono tabular-nums font-bold text-[var(--text-primary)]">
                      {subjectPercent}%
                    </span>
                  </div>
                </div>

                {subjectGroupCards}
              </div>
            );
          })}

          {!renderedAnyChapter && (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 text-center space-y-2.5">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                No matching chapters found
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Try clearing your active search or filter criteria.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          )}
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
