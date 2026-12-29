import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { PriorityZone, Profile, StageKey, StageStatus, LanguageMode, BoardPracticeTab } from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import {
  computeZoneSummary,
  getChapterPriorityZone,
  PRIORITY_ZONE_META,
} from '../data/priorityZones';
import {
  buildPriorityZoneBlueprintDocument,
  InAppReaderDocument,
} from '../data/inAppResourceReader';
import { InAppDocumentReaderModal } from './InAppDocumentReaderModal';
import { SstMapAtlasWidget } from './SstMapAtlasWidget';
import { SubjectStageBuilder } from './SubjectStageBuilder';
import { SubjectOnlyStagesPanel } from './SubjectOnlyStagesPanel';
import { getStagesForSubject } from '../data/stagesCatalog';
import { DEFAULT_SELECTED_SUBJECT_IDS, updateStreak } from '../utils/storage';
import { fireCelebrationConfetti } from '../utils/winterSeason';
import { CardSnowCap, CardSectionSnowfall } from './seasonal/CardSnowOverlay';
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
  stages: ReturnType<typeof getStagesForSubject>;
  chapterStages: Record<string, StageStatus> | undefined;
  targetStageKey?: string;
  singleRow?: boolean;
  compact?: boolean;
  overflowCount?: number;
  isExpanded?: boolean;
  onToggleOverflow?: () => void;
  onCycleStage: (stageKey: StageKey, currentStatus: StageStatus | undefined) => void;
}

const ChapterStageGrid: React.FC<ChapterStageGridProps> = ({
  stages,
  chapterStages = {},
  targetStageKey,
  singleRow = false,
  compact = false,
  overflowCount = 0,
  isExpanded = false,
  onToggleOverflow,
  onCycleStage,
}) => {
  const showOverflowToggle = singleRow && overflowCount > 0 && Boolean(onToggleOverflow);

  const renderStageButton = (st: ReturnType<typeof getStagesForSubject>[number]) => {
    const status: StageStatus = chapterStages[st.key] || 'none';
    const isDone = status === 'done';
    const isInProgress = status === 'in_progress';
    const isTargeted = targetStageKey === st.key;

    if (compact && singleRow) {
      return (
        <button
          key={st.key}
          type="button"
          onClick={() => onCycleStage(st.key, status)}
          className={`min-h-[48px] px-1.5 sm:px-2 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 border text-[11px] font-bold transition-all duration-200 cursor-pointer select-none bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] active:scale-[0.98] flex-1 min-w-0 ${
            isTargeted
              ? 'ring-2 ring-cyan-400 border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.35)] stage-targeted-beacon'
              : isDone
              ? 'border-2 border-emerald-500 text-emerald-300'
              : isInProgress
              ? 'text-amber-300 animate-border-blink-only'
              : 'border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
          }`}
          title={`Tap to cycle stage: ${st.label}${isTargeted ? ' (Today Target)' : ''}`}
          aria-label={`${st.label}: ${isDone ? 'Done' : isInProgress ? 'Doing' : 'Not started'}`}
        >
          <span className="flex items-center justify-center gap-1 min-w-0 max-w-full">
            <span className="text-[13px] leading-none shrink-0" aria-hidden="true">
              {st.emoji || '📖'}
            </span>
            <span className="text-[10.5px] sm:text-[11px] font-bold leading-tight truncate">
              {st.shortLabel}
            </span>
          </span>
          <span className="leading-none flex items-center justify-center">
            {isTargeted && !isDone ? (
              <span className="px-1.5 py-[1px] rounded text-[9px] bg-cyan-400 text-slate-950 font-black animate-pulse whitespace-nowrap">
                Target
              </span>
            ) : isDone ? (
              <span className="text-[10px] font-black text-emerald-400 whitespace-nowrap">
                ✓ Done
              </span>
            ) : isInProgress ? (
              <span className="px-1.5 py-[1px] rounded text-[9px] bg-amber-400 text-slate-950 font-black whitespace-nowrap">
                Doing
              </span>
            ) : (
              <span className="text-[10px] text-[var(--text-muted)] font-medium whitespace-nowrap">
                Start
              </span>
            )}
          </span>
        </button>
      );
    }

    return (
      <button
        key={st.key}
        type="button"
        onClick={() => onCycleStage(st.key, status)}
        className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl flex items-center justify-between gap-1.5 border text-xs font-bold transition-all duration-200 cursor-pointer select-none bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] active:scale-[0.98] w-full min-w-0 ${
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
  };

  if (singleRow) {
    return (
      <div className="flex items-stretch flex-nowrap gap-1.5 sm:gap-2 w-full min-w-0">
        <div
          className="grid gap-1.5 sm:gap-2 flex-1 min-w-0"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, stages.length)}, minmax(0, 1fr))`,
          }}
        >
          {stages.map(renderStageButton)}
        </div>
        {showOverflowToggle && (
          <button
            type="button"
            onClick={onToggleOverflow}
            aria-expanded={isExpanded}
            aria-label={
              isExpanded
                ? `Hide ${overflowCount} extra stages`
                : `Show ${overflowCount} more stages`
            }
            title={
              isExpanded
                ? `Hide ${overflowCount} extra stages`
                : `Show ${overflowCount} more stages`
            }
            className={`shrink-0 ${
              compact ? 'min-h-[48px] px-2 sm:px-2.5' : 'min-h-[44px] px-2.5 sm:px-3'
            } rounded-xl border text-[11px] font-extrabold flex flex-col items-center justify-center gap-0.5 transition-all duration-200 cursor-pointer select-none whitespace-nowrap ${
              isExpanded
                ? 'bg-[var(--accent-primary)]/18 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-blue-500/55 hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
            }`}
          >
            <span className="leading-none font-mono tabular-nums">
              {isExpanded ? 'Less' : `+${overflowCount}`}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-3 h-3 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 shrink-0" />
            )}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 w-full">
      {stages.map(renderStageButton)}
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

  const [searchQuery, setSearchQuery] = useState('');
  const [unifiedFilter, setUnifiedFilter] = useState<
    'all' | 'pending' | 'completed' | 'highYield' | 'zone:red' | 'zone:yellow' | 'zone:green'
  >('all');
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
    if (!zoneSummary.hasEnrolledZoneSubjects && unifiedFilter.startsWith('zone:')) {
      setUnifiedFilter('all');
    }
  }, [zoneSummary.hasEnrolledZoneSubjects, unifiedFilter]);

  useEffect(() => {
    if (mobileSearchOpen) {
      const t = window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [mobileSearchOpen]);

  // Auto-scroll and expand targeted chapter on app-native redirect
  useEffect(() => {
    if (!targetChapterFocus?.chapterId) return;
    setExpandedChapterId(`${targetChapterFocus.subjectId}:${targetChapterFocus.chapterId}`);
    const timer = setTimeout(() => {
      const el = document.getElementById(`chapter-card-${targetChapterFocus.chapterId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [targetChapterFocus?.timestamp, targetChapterFocus?.chapterId, targetChapterFocus?.subjectId]);

  const isWideContainer = containerWidth >= 640;
  const cardInnerWidth = Math.max(220, containerWidth - (isWideContainer ? 32 : 24));
  const stageGap = isWideContainer ? 8 : 6;
  const minHorizontalStageWidth = 128;
  const minCompactStageWidth = isWideContainer ? 84 : 72;
  const overflowToggleWidth = isWideContainer ? 54 : 46;

  // Priority 1: Fit ALL stages for a given subject in one single row on both mobile and desktop.
  const getStageRowLayout = (stageCount: number) => {
    const allFitHorizontal =
      stageCount * minHorizontalStageWidth +
        Math.max(0, stageCount - 1) * stageGap <=
      cardInnerWidth;
    const allFitCompact =
      stageCount * minCompactStageWidth +
        Math.max(0, stageCount - 1) * stageGap <=
      cardInnerWidth;

    const stagesFitInOneRow = allFitHorizontal || allFitCompact;
    const availableWithToggle = Math.max(
      minCompactStageWidth,
      cardInnerWidth - overflowToggleWidth - stageGap
    );
    const maxVisibleStagesInRow = stagesFitInOneRow
      ? stageCount
      : Math.max(
          1,
          Math.min(
            stageCount - 1,
            Math.floor((availableWithToggle + stageGap) / (minCompactStageWidth + stageGap))
          )
        );
    const estimatedVisibleStageWidth =
      maxVisibleStagesInRow > 0
        ? ((stagesFitInOneRow ? cardInnerWidth : availableWithToggle) -
            Math.max(0, maxVisibleStagesInRow - 1) * stageGap) /
          maxVisibleStagesInRow
        : minHorizontalStageWidth;
    const useCompactSingleRowTiles =
      !allFitHorizontal && estimatedVisibleStageWidth < minHorizontalStageWidth;
    const hasStageOverflow = stageCount > maxVisibleStagesInRow;
    return { maxVisibleStagesInRow, useCompactSingleRowTiles, hasStageOverflow };
  };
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
      fireCelebrationConfetti({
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
      const subjectStages = getStagesForSubject(profile, subjectId);
      const chProg = profile.progress[subjectId]?.[chapterId]?.stages || {};
      const doneOthers = subjectStages.filter(
        (s) => s.key !== stageKey && chProg[s.key] === 'done'
      ).length;
      if (subjectStages.length > 0 && doneOthers === subjectStages.length - 1) {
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
  const [customizeStagesSubjectId, setCustomizeStagesSubjectId] = useState<string | null>(null);
  const [customizeStagesTab, setCustomizeStagesTab] = useState<'chapters' | 'subject'>('chapters');
  const [quietToast, setQuietToast] = useState<string | null>(null);
  const [zoneBlueprintDoc, setZoneBlueprintDoc] = useState<InAppReaderDocument | null>(null);

  useEffect(() => {
    if (!customizeStagesSubjectId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCustomizeStagesSubjectId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [customizeStagesSubjectId]);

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
        const subjectStages = getStagesForSubject(profile, sId);
        const stagesState = newProgress[sId]?.[cId]?.stages || {};
        const allDone =
          subjectStages.length > 0 && subjectStages.every((st) => stagesState[st.key] === 'done');
        const wasAllDoneBefore =
          subjectStages.length > 0 &&
          subjectStages.every(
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
  const hasActiveFilter = unifiedFilter !== 'all';

  const clearAllFilters = () => {
    setSearchQuery('');
    setUnifiedFilter('all');
  };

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
        className="relative z-30 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-2.5 pb-2.5 pt-5 sm:px-4 sm:pb-4 sm:pt-6 shadow-sm space-y-2.5"
      >
        <CardSnowCap variant="wide" className="rounded-t-2xl" />
        <CardSectionSnowfall density="hero" className="rounded-t-2xl" />
        {/* MOBILE / SMALL SCREEN HEADER (< lg): Custom Subject Picker + Search Icon + Filter Icon */}
        <div className="relative z-30 flex lg:hidden items-center gap-2 min-w-0">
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

          {isGuestLocked ? (
            <button
              type="button"
              onClick={triggerCompleteProfile}
              title="Unlock Fast Catch-Up"
              className="h-11 px-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span>Catch-Up</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setMobileFilterOpen(false);
                setIsBatchModalOpen(true);
              }}
              title="Fast Catch-Up: Batch complete stages"
              className="h-11 px-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span>Fast Catch-Up</span>
            </button>
          )}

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
                onChange={(e) => setSearchQuery(e.target.value)}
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

        {/* MOBILE EXPANDABLE UNIFIED FILTER DRAWER */}
        {mobileFilterOpen && (
          <div className="lg:hidden pt-2 border-t border-[var(--border-color)] space-y-2 animate-in fade-in duration-150">
            <div className="relative">
              <select
                aria-label="Filter chapters and priority zones"
                value={unifiedFilter}
                onChange={(e) => setUnifiedFilter(e.target.value as typeof unifiedFilter)}
                className="w-full appearance-none h-10 pl-3 pr-9 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 focus:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer outline-none"
              >
                <option value="all">Filter: All Chapters</option>
                <optgroup label="By Completion Status">
                  <option value="pending">Pending Chapters</option>
                  <option value="completed">Completed Chapters</option>
                  <option value="highYield">High-Yield Chapters</option>
                </optgroup>
                {zoneSummary.hasEnrolledZoneSubjects && (
                  <optgroup label="By 90-Day Priority Zone">
                    {(['red', 'yellow', 'green'] as PriorityZone[]).map((zKey) => {
                      const meta = PRIORITY_ZONE_META[zKey];
                      const bucket = zoneSummary.buckets[zKey];
                      if (bucket.totalChapters === 0) return null;
                      return (
                        <option key={zKey} value={`zone:${zKey}`}>
                          {meta.emoji} {meta.shortLabel} Zone ({bucket.completedChapters}/{bucket.totalChapters} · {bucket.percentComplete}%)
                        </option>
                      );
                    })}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>

            <div className="flex items-center justify-between gap-2">
              {zoneSummary.hasEnrolledZoneSubjects && (
                <button
                  type="button"
                  onClick={() => setZoneBlueprintDoc(buildPriorityZoneBlueprintDocument())}
                  className="min-h-[38px] flex-1 px-3 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 text-[var(--accent-primary)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Zone Guide</span>
                </button>
              )}

              {(hasActiveSearch || unifiedFilter !== 'all') && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        {/* DESKTOP HEADER (>= lg): Full inline unified toolbar */}
        <div className="relative z-30 hidden lg:block space-y-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <h1 className="text-xl font-black text-[var(--text-primary)] tracking-tight whitespace-nowrap">
                  Chapters &amp; Stage Mastery
                </h1>
                <InfoTooltip
                  text="Tap any stage to cycle: Start → Doing (amber) → Done (green ✓). Use the unified filter for status & 90-day priority zones."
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

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {/* Single Unified Filter Dropdown (Status + 90-Day Priority Zones) */}
              <div className="relative min-w-[215px]">
                <select
                  aria-label="Filter chapters and priority zones"
                  value={unifiedFilter}
                  onChange={(e) => setUnifiedFilter(e.target.value as typeof unifiedFilter)}
                  className="w-full appearance-none h-9 pl-3 pr-8 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 hover:border-[var(--accent-primary)] focus:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer outline-none"
                >
                  <option value="all">Filter: All Chapters</option>
                  <optgroup label="By Completion Status">
                    <option value="pending">Pending Chapters</option>
                    <option value="completed">Completed Chapters</option>
                    <option value="highYield">High-Yield Chapters</option>
                  </optgroup>
                  {zoneSummary.hasEnrolledZoneSubjects && (
                    <optgroup label="By 90-Day Priority Zone">
                      {(['red', 'yellow', 'green'] as PriorityZone[]).map((zKey) => {
                        const meta = PRIORITY_ZONE_META[zKey];
                        const bucket = zoneSummary.buckets[zKey];
                        if (bucket.totalChapters === 0) return null;
                        return (
                          <option key={zKey} value={`zone:${zKey}`}>
                            {meta.emoji} {meta.shortLabel} Zone ({bucket.completedChapters}/{bucket.totalChapters} · {bucket.percentComplete}%)
                          </option>
                        );
                      })}
                    </optgroup>
                  )}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              {zoneSummary.hasEnrolledZoneSubjects && (
                <button
                  type="button"
                  onClick={() => setZoneBlueprintDoc(buildPriorityZoneBlueprintDocument())}
                  className="h-9 px-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 hover:border-[var(--accent-primary)] text-[var(--accent-primary)] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                  title="Read Red/Yellow/Green 90-Day Priority Zone Blueprint"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Zone Guide</span>
                </button>
              )}

              <div className="relative w-60 shrink-0">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5 pointer-events-none" />
                <AutoGrowPromptInput
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Search chapter..."
                  className="w-full h-9 pl-9 pr-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Chapters Listing */}
      <div className="space-y-4 pb-2">
          {visibleSubjects.map((subject) => {
            const allowedIds = profile.examSyllabus[subject.id] || [];
            const subProg = profile.progress[subject.id] || {};
            const displaySubjectName = getLocalizedSubjectName(subject.id, subject.name, language);
            const activeStages = getStagesForSubject(profile, subject.id);
            const {
              maxVisibleStagesInRow,
              useCompactSingleRowTiles,
              hasStageOverflow,
            } = getStageRowLayout(activeStages.length);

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

                  if (unifiedFilter === 'completed' && !isCompleted) return false;
                  if (unifiedFilter === 'pending' && isCompleted) return false;
                  if (unifiedFilter === 'highYield' && !ch.highYield) return false;
                  const chZone = ch.priorityZone || getChapterPriorityZone(ch.id);
                  if (unifiedFilter.startsWith('zone:') && chZone !== unifiedFilter.slice(5)) return false;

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
                                            <span>
                                              {hasStageOverflow
                                                ? `+${Math.max(0, activeStages.length - maxVisibleStagesInRow)} & Notes`
                                                : 'Notes'}
                                            </span>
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

                              {/* SINGLE-ROW STAGE BAR: Fits all stages if possible; otherwise fits max possible + smart priority promotion */}
                              {(() => {
                                const targetedStage = isTargetedChapter
                                  ? targetChapterFocus?.stageKey
                                  : undefined;

                                let visibleStages = activeStages;
                                let overflowStages: typeof activeStages = [];

                                if (hasStageOverflow) {
                                  const inProgressList: typeof activeStages = [];
                                  const notStartedList: typeof activeStages = [];
                                  const doneList: typeof activeStages = [];

                                  for (const st of activeStages) {
                                    const status: StageStatus = chProg.stages?.[st.key] || 'none';
                                    if (status === 'in_progress') {
                                      inProgressList.push(st);
                                    } else if (status === 'done') {
                                      doneList.push(st);
                                    } else {
                                      notStartedList.push(st);
                                    }
                                  }

                                  if (targetedStage) {
                                    const promoteTarget = (list: typeof activeStages) => {
                                      const idx = list.findIndex((s) => s.key === targetedStage);
                                      if (idx > 0) {
                                        const [targetItem] = list.splice(idx, 1);
                                        list.unshift(targetItem);
                                      }
                                    };
                                    promoteTarget(inProgressList);
                                    promoteTarget(notStartedList);
                                  }

                                  const prioritized = [
                                    ...inProgressList,
                                    ...notStartedList,
                                    ...doneList,
                                  ];
                                  visibleStages = prioritized.slice(0, maxVisibleStagesInRow);
                                  overflowStages = prioritized.slice(maxVisibleStagesInRow);
                                }

                                return (
                                  <div className="pt-2.5 mt-2.5 sm:pt-3 sm:mt-3 border-t border-[var(--border-color)]">
                                    {isGuestLocked ? (
                                      <LockedFeatureOverlay
                                        variant="compact"
                                        featureLabel="Stage Mastery"
                                        onCompleteProfile={triggerCompleteProfile}
                                      >
                                        <ChapterStageGrid
                                          stages={visibleStages}
                                          chapterStages={chProg.stages}
                                          targetStageKey={targetedStage}
                                          singleRow
                                          compact={useCompactSingleRowTiles}
                                          overflowCount={overflowStages.length}
                                          isExpanded={isExpanded}
                                          onToggleOverflow={() =>
                                            setExpandedChapterId(isExpanded ? null : cardKey)
                                          }
                                          onCycleStage={() => {}}
                                        />
                                      </LockedFeatureOverlay>
                                    ) : (
                                      <ChapterStageGrid
                                        stages={visibleStages}
                                        chapterStages={chProg.stages}
                                        targetStageKey={targetedStage}
                                        singleRow
                                        compact={useCompactSingleRowTiles}
                                        overflowCount={overflowStages.length}
                                        isExpanded={isExpanded}
                                        onToggleOverflow={() =>
                                          setExpandedChapterId(isExpanded ? null : cardKey)
                                        }
                                        onCycleStage={(stKey, stStatus) =>
                                          cycleStageStatus(subject.id, chapter.id, stKey, stStatus)
                                        }
                                      />
                                    )}
                                  </div>
                                );
                              })()}
                            </div>

                            {/* EXPANDED DRAWER: Shows only overflow stages (when all don't fit in 1 row), mobile actions & Revision Notes */}
                            {isExpanded && (
                              <div className="px-3 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/35 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                                {hasStageOverflow && (() => {
                                  const targetedStage = isTargetedChapter
                                    ? targetChapterFocus?.stageKey
                                    : undefined;
                                  const inProgressList: typeof activeStages = [];
                                  const notStartedList: typeof activeStages = [];
                                  const doneList: typeof activeStages = [];

                                  for (const st of activeStages) {
                                    const status: StageStatus = chProg.stages?.[st.key] || 'none';
                                    if (status === 'in_progress') {
                                      inProgressList.push(st);
                                    } else if (status === 'done') {
                                      doneList.push(st);
                                    } else {
                                      notStartedList.push(st);
                                    }
                                  }

                                  if (targetedStage) {
                                    const promoteTarget = (list: typeof activeStages) => {
                                      const idx = list.findIndex((s) => s.key === targetedStage);
                                      if (idx > 0) {
                                        const [targetItem] = list.splice(idx, 1);
                                        list.unshift(targetItem);
                                      }
                                    };
                                    promoteTarget(inProgressList);
                                    promoteTarget(notStartedList);
                                  }

                                  const overflowStages = [
                                    ...inProgressList,
                                    ...notStartedList,
                                    ...doneList,
                                  ].slice(maxVisibleStagesInRow);

                                  return overflowStages.length > 0 ? (
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                                        <span>Remaining Stages ({overflowStages.length})</span>
                                        <span className="normal-case font-sans text-[10px]">
                                          Completed move here automatically
                                        </span>
                                      </div>
                                      {isGuestLocked ? (
                                        <LockedFeatureOverlay
                                          variant="compact"
                                          featureLabel="Stage Mastery"
                                          onCompleteProfile={triggerCompleteProfile}
                                        >
                                          <ChapterStageGrid
                                            stages={overflowStages}
                                            chapterStages={chProg.stages}
                                            targetStageKey={targetedStage}
                                            onCycleStage={() => {}}
                                          />
                                        </LockedFeatureOverlay>
                                      ) : (
                                        <ChapterStageGrid
                                          stages={overflowStages}
                                          chapterStages={chProg.stages}
                                          targetStageKey={targetedStage}
                                          onCycleStage={(stKey, stStatus) =>
                                            cycleStageStatus(subject.id, chapter.id, stKey, stStatus)
                                          }
                                        />
                                      )}
                                    </div>
                                  ) : null;
                                })()}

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
                    {!isGuestLocked && onUpdateProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomizeStagesTab('chapters');
                          setCustomizeStagesSubjectId(subject.id);
                        }}
                        title={`Customize study stages for ${displaySubjectName}`}
                        className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                        <span className="hidden sm:inline">Customize Stages</span>
                        <span className="sm:hidden">Stages</span>
                      </button>
                    )}
                    <div className="hidden sm:block w-20 sm:w-24 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-color)]">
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

                {subject.id === 'sst' && (
                  <SstMapAtlasWidget
                    id={`chapters-sst-map-atlas-${subject.id}`}
                    defaultOpen={false}
                    collapsible
                  />
                )}

                <SubjectOnlyStagesPanel
                  profile={profile}
                  subjectId={subject.id}
                  subjectName={subject.name}
                  subjectColor={subject.color}
                  language={language}
                  isGuestLocked={isGuestLocked}
                  onCompleteProfile={triggerCompleteProfile}
                  onUpdateProfile={onUpdateProfile}
                  onOpenCustomize={(id) => {
                    setCustomizeStagesTab('subject');
                    setCustomizeStagesSubjectId(id);
                  }}
                />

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

      <InAppDocumentReaderModal
        document={zoneBlueprintDoc}
        onClose={() => setZoneBlueprintDoc(null)}
      />

      {/* Per-Subject Custom Stage Builder Modal */}
      {customizeStagesSubjectId &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Customize subject study stages"
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setCustomizeStagesSubjectId(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 sm:px-5 border-b border-[var(--border-color)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <h2 className="text-sm sm:text-base font-black text-[var(--text-primary)] truncate">
                    Customize Study Stages
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomizeStagesSubjectId(null)}
                  aria-label="Close customize stages dialog"
                  className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
                <SubjectStageBuilder
                  profile={profile}
                  onUpdateProfile={onUpdateProfile}
                  initialSubjectId={customizeStagesSubjectId}
                  initialTab={customizeStagesTab}
                  onNotify={(msg) => setQuietToast(msg)}
                  language={language}
                  compact
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
