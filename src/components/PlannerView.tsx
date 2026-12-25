import React, { useMemo } from 'react';
import { Profile, ActiveScreen, LanguageMode } from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import { buildSuggestedExamDateSheet } from '../data/plannerPresets';
import { getLocalStudyDateKey } from '../utils/storage';
import { CalendarDays, RotateCcw, BookOpen } from 'lucide-react';
import { InfoTooltip } from './InfoTooltip';
import { CardSnowCap, CardSectionSnowfall } from './seasonal/CardSnowOverlay';

interface PlannerViewProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  onNavigate?: (screen: ActiveScreen) => void;
  onOpenSubjectChapters?: (subjectId: string) => void;
  language?: LanguageMode;
}

function getDaysBetweenIso(targetIso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((targetIso || '').trim());
  if (!m) return NaN;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  onOpenSubjectChapters,
}) => {
  const todayKey = getLocalStudyDateKey();

  const enrolledSubjects = useMemo(() => {
    const ids = profile.selectedSubjectIds || ['maths', 'science', 'sst', 'english', 'hindi_b'];
    const filtered = CLASS_10_SUBJECTS.filter((s) => ids.includes(s.id));
    return filtered.length > 0 ? filtered : CLASS_10_SUBJECTS.slice(0, 5);
  }, [profile.selectedSubjectIds]);

  const effectiveDateSheet = useMemo(() => {
    const suggested = buildSuggestedExamDateSheet(
      enrolledSubjects.map((s) => s.id),
      profile.firstPaperDate
    );
    return {
      ...suggested,
      ...(profile.examDateSheet || {}),
    };
  }, [enrolledSubjects, profile.firstPaperDate, profile.examDateSheet]);

  const handleExamDateChange = (subjectId: string, newDateIso: string) => {
    if (isGuestPreview || !newDateIso) return;
    onUpdateProfile({
      ...profile,
      examDateSheet: {
        ...effectiveDateSheet,
        [subjectId]: newDateIso,
      },
    });
  };

  const handleResetDateSheet = () => {
    if (isGuestPreview) return;
    const suggested = buildSuggestedExamDateSheet(
      enrolledSubjects.map((s) => s.id),
      profile.firstPaperDate
    );
    onUpdateProfile({
      ...profile,
      examDateSheet: suggested,
    });
  };

  const sortedDateSheet = useMemo(() => {
    return [...enrolledSubjects].sort((a, b) => {
      const dateA = effectiveDateSheet[a.id] || '2099-12-31';
      const dateB = effectiveDateSheet[b.id] || '2099-12-31';
      return dateA.localeCompare(dateB);
    });
  }, [enrolledSubjects, effectiveDateSheet]);

  const upcomingExamCount = sortedDateSheet.filter((sub) => {
    const d = getDaysBetweenIso(effectiveDateSheet[sub.id] || '');
    return !Number.isNaN(d) && d >= 0;
  }).length;

  return (
    <div className="space-y-4 sm:space-y-5 pb-16 sm:pb-20 animate-in fade-in min-w-0">
      {/* Compact Header */}
      <div
        data-guide-target="planner-workspace"
        className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <CardSnowCap variant="wide" />
        <CardSectionSnowfall density="hero" />
        <div className="relative z-10 min-w-0 space-y-1">
          <p className="text-[11px] font-semibold text-[var(--text-muted)]">
            {todayKey} · Live Board Countdown
          </p>
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)] truncate">
              Exam Date-Sheet
            </h1>
            <InfoTooltip
              text="Track real countdowns for each enrolled Class 10 board paper date and jump straight to any subject chapters."
              label="Exam Date-Sheet info"
            />
          </div>
        </div>

        <div className="rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 px-3.5 py-2 text-center shrink-0 self-start sm:self-auto">
          <div className="text-lg font-black font-mono tabular-nums text-[var(--accent-primary)]">
            {upcomingExamCount} / {sortedDateSheet.length}
          </div>
          <div className="text-[10px] font-semibold text-[var(--text-muted)]">
            Upcoming Papers
          </div>
        </div>
      </div>

      {/* Board Exam Date-Sheet Section */}
      <div
        data-guide-target="planner-datesheet"
        className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm space-y-4"
      >
        <CardSnowCap variant="wide" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              Enrolled Subject Exam Dates
            </h2>
          </div>
          {!isGuestPreview && (
            <button
              type="button"
              onClick={handleResetDateSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-rose-500/75 text-xs font-bold text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
              title="Reset dates relative to 1st Paper Target Date"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Auto-Fill Dates</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {sortedDateSheet.map((sub) => {
            const isoDate = effectiveDateSheet[sub.id] || '';
            const daysLeft = getDaysBetweenIso(isoDate);
            const badgeText = Number.isNaN(daysLeft)
              ? 'Set date'
              : daysLeft < 0
              ? 'Completed'
              : daysLeft === 0
              ? 'Exam Today'
              : `${daysLeft}d left`;

            const badgeColor = Number.isNaN(daysLeft)
              ? 'text-[var(--text-secondary)]'
              : daysLeft < 0
              ? 'text-emerald-500'
              : daysLeft <= 14
              ? 'text-amber-500'
              : 'text-[var(--accent-primary)]';

            return (
              <div
                key={sub.id}
                className={`rounded-xl bg-[var(--bg-elevated)] border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
                  Number.isNaN(daysLeft)
                    ? 'border-[var(--border-color)]'
                    : daysLeft < 0
                    ? 'border-emerald-500/45'
                    : daysLeft <= 14
                    ? 'border-amber-500/45'
                    : 'border-sky-500/40'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {sub.name}
                  </div>
                  <div className={`text-xs font-mono tabular-nums font-bold ${badgeColor}`}>
                    {badgeText} · Code {sub.code}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                  <input
                    type="date"
                    value={isoDate}
                    disabled={isGuestPreview}
                    onChange={(e) => handleExamDateChange(sub.id, e.target.value)}
                    aria-label={`Exam date for ${sub.name}`}
                    className="w-full min-w-0 max-w-full sm:w-auto px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-blue-500/55 text-xs font-mono text-[var(--text-primary)] disabled:opacity-60 shrink-0"
                  />
                  {onOpenSubjectChapters && (
                    <button
                      type="button"
                      onClick={() => onOpenSubjectChapters(sub.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                      title={`Open chapters for ${sub.name}`}
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Chapters</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
