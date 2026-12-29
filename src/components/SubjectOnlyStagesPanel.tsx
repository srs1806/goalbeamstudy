import React, { useMemo, useState } from 'react';
import { LanguageMode, Profile, StageStatus, SubjectOnlyStage } from '../types/tracker';
import {
  getSubjectOnlyStagesForSubject,
  nextStageStatus,
  summarizeSubjectOnlyStages,
} from '../data/stagesCatalog';
import { getLocalizedSubjectName } from '../utils/chapterTranslations';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Circle,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';

interface SubjectOnlyStagesPanelProps {
  profile: Profile;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  language?: LanguageMode;
  isGuestLocked?: boolean;
  onCompleteProfile?: () => void;
  onUpdateProfile?: (updatedProfile: Profile) => void;
  onOpenCustomize: (subjectId: string) => void;
}

export const SubjectOnlyStagesPanel: React.FC<SubjectOnlyStagesPanelProps> = ({
  profile,
  subjectId,
  subjectName,
  subjectColor,
  language = 'en',
  isGuestLocked = false,
  onCompleteProfile,
  onUpdateProfile,
  onOpenCustomize,
}) => {
  const [isOpen, setIsOpen] = useState(true);

  const stages = useMemo(
    () => getSubjectOnlyStagesForSubject(profile, subjectId),
    [profile, subjectId]
  );

  const localizedSubject = getLocalizedSubjectName(subjectId, subjectName, language);

  const summary = useMemo(() => summarizeSubjectOnlyStages(stages), [stages]);

  const handleToggleItemStatus = (stageKey: string, itemIndex: number) => {
    if (isGuestLocked) {
      onCompleteProfile?.();
      return;
    }
    if (!onUpdateProfile) return;

    const nextStages: SubjectOnlyStage[] = stages.map((st) => {
      if (st.key !== stageKey) return st;
      const nextStatuses = [...st.statuses];
      nextStatuses[itemIndex] = nextStageStatus(nextStatuses[itemIndex] || 'none');
      return {
        ...st,
        statuses: nextStatuses,
      };
    });

    onUpdateProfile({
      ...profile,
      subjectOnlyStages: {
        ...(profile.subjectOnlyStages || {}),
        [subjectId]: nextStages,
      },
    });
  };

  // Compact empty invitation when no subject-specific stages are configured for this subject yet
  if (stages.length === 0) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-dashed border-[var(--border-color)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0"
            style={{ color: subjectColor }}
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[var(--text-primary)]">
              Subject-Specific Stages
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Add Sample Papers, PYQs, Pre-Boards &amp; choose how many for {localizedSubject}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenCustomize(subjectId)}
          className="h-8 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span>Customize</span>
        </button>
      </div>
    );
  }

  const overallPct =
    summary.totalItems > 0 ? Math.round((summary.doneItems / summary.totalItems) * 100) : 0;

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm">
      {/* Header Row */}
      <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <div
            className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0"
            style={{ color: subjectColor }}
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
              Subject-Specific Stages
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums truncate">
              {summary.doneItems}/{summary.totalItems} done
              {summary.doingItems > 0 ? ` · ${summary.doingItems} doing` : ''}
              {` · ${stages.length} stage${stages.length > 1 ? 's' : ''}`}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block w-16 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-color)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${overallPct}%`,
                backgroundColor: subjectColor,
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => onOpenCustomize(subjectId)}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title={`Customize subject-specific stages for ${localizedSubject}`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-label={isOpen ? 'Collapse subject stages' : 'Expand subject stages'}
            className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Auto-Numbered Stage Items */}
      {isOpen && (
        <div className="px-3.5 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/25 space-y-3">
          {stages.map((stage) => {
            const doneCount = stage.statuses.filter((s) => s === 'done').length;
            const stagePct = stage.count > 0 ? Math.round((doneCount / stage.count) * 100) : 0;

            return (
              <div
                key={stage.key}
                className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-sm shrink-0" aria-hidden="true">
                      {stage.emoji || '📄'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                        {stage.label}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)] font-mono tabular-nums">
                        {doneCount}/{stage.count} done · {stagePct}%
                      </div>
                    </div>
                  </div>
                  <div className="hidden sm:block w-20 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden shrink-0">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${stagePct}%`,
                        backgroundColor: stagePct === 100 ? '#10b981' : subjectColor,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {stage.statuses.map((status, idx) => {
                    const label = `${stage.unitLabel} ${idx + 1}`;
                    return (
                      <button
                        key={`${stage.key}_${idx}`}
                        type="button"
                        onClick={() => handleToggleItemStatus(stage.key, idx)}
                        title={`${stage.label} — ${label} (tap to change status)`}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                          status === 'done'
                            ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-500'
                            : status === 'in_progress'
                            ? 'bg-amber-500/15 border-amber-500/70 text-amber-500'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {status === 'done' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : status === 'in_progress' ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        )}
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <p className="text-[10.5px] text-[var(--text-muted)]">
            Tap any {stages[0]?.unitLabel || 'Paper'} to cycle: Not Started → Doing → Done.
          </p>
        </div>
      )}
    </div>
  );
};
