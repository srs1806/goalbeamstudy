import React, { useMemo, useState } from 'react';
import {
  LanguageMode,
  Profile,
  StageStatus,
  SubjectPaperKind,
  SubjectPaperRecord,
} from '../types/tracker';
import { getDefaultPapersForSubject, getPapersForSubject } from '../data/stagesCatalog';
import { getLocalizedSubjectName } from '../utils/chapterTranslations';
import {
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

interface SubjectPapersPanelProps {
  profile: Profile;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  language?: LanguageMode;
  isGuestLocked?: boolean;
  onCompleteProfile?: () => void;
  onUpdateProfile?: (updatedProfile: Profile) => void;
}

const PAPER_KIND_LABELS: Record<SubjectPaperKind, string> = {
  pyq: 'PYQ',
  sqp: 'SQP',
  preboard: 'Pre-Board',
  custom: 'Custom',
};

const DEFAULT_PAPER_IDS = new Set([
  'sqp_2026',
  'pyq_2025',
  'pyq_2024',
  'pyq_2023',
  'pyq_2022',
  'pyq_2021',
]);

export const SubjectPapersPanel: React.FC<SubjectPapersPanelProps> = ({
  profile,
  subjectId,
  subjectName,
  subjectColor,
  language = 'en',
  isGuestLocked = false,
  onCompleteProfile,
  onUpdateProfile,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newYear, setNewYear] = useState('2026');
  const [newKind, setNewKind] = useState<SubjectPaperKind>('pyq');
  const defaultMaxMarks = subjectId === 'it_402' ? 50 : 80;
  const [newMaxMarks, setNewMaxMarks] = useState(String(defaultMaxMarks));
  const [formError, setFormError] = useState('');

  const papers = useMemo(() => getPapersForSubject(profile, subjectId), [profile, subjectId]);
  const localizedSubject = getLocalizedSubjectName(subjectId, subjectName, language);

  const summary = useMemo(() => {
    const solved = papers.filter((p) => p.status === 'done').length;
    const inProg = papers.filter((p) => p.status === 'in_progress').length;
    const scored = papers.filter(
      (p) => typeof p.score === 'number' && Number.isFinite(p.score) && (p.maxMarks || defaultMaxMarks) > 0
    );
    const avgPct =
      scored.length > 0
        ? Math.round(
            (scored.reduce((acc, p) => acc + (p.score || 0) / (p.maxMarks || defaultMaxMarks), 0) /
              scored.length) *
              100
          )
        : null;
    const avgRaw =
      scored.length > 0
        ? Math.round(
            (scored.reduce((acc, p) => acc + (p.score || 0), 0) / scored.length) * 10
          ) / 10
        : null;
    return { solved, inProg, total: papers.length, avgPct, avgRaw, scoredCount: scored.length };
  }, [papers, defaultMaxMarks]);

  const savePapers = (nextPapers: SubjectPaperRecord[]) => {
    if (isGuestLocked) {
      onCompleteProfile?.();
      return;
    }
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      subjectPapers: {
        ...(profile.subjectPapers || {}),
        [subjectId]: nextPapers,
      },
    });
  };

  const handleStatusChange = (paperId: string, status: StageStatus) => {
    const next = papers.map((p) => {
      if (p.id !== paperId) return p;
      return {
        ...p,
        status,
        completedAt: status === 'done' ? new Date().toISOString() : undefined,
      };
    });
    savePapers(next);
  };

  const handleScoreChange = (paperId: string, rawValue: string) => {
    const trimmed = rawValue.trim();
    const next = papers.map((p) => {
      if (p.id !== paperId) return p;
      if (trimmed === '') {
        return { ...p, score: undefined };
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) return p;
      const cap = p.maxMarks || defaultMaxMarks;
      const clamped = Math.max(0, Math.min(cap, parsed));
      return {
        ...p,
        score: clamped,
        status: p.status === 'none' ? ('done' as StageStatus) : p.status,
        completedAt: p.status === 'none' ? new Date().toISOString() : p.completedAt,
      };
    });
    savePapers(next);
  };

  const handleDeletePaper = (paperId: string) => {
    savePapers(papers.filter((p) => p.id !== paperId));
  };

  const handleAddPaper = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = newLabel.trim();
    if (!trimmedLabel) {
      setFormError('Enter a paper title first.');
      return;
    }
    const parsedYear = newYear.trim() ? parseInt(newYear.trim(), 10) : undefined;
    const validYear =
      parsedYear && Number.isFinite(parsedYear) && parsedYear >= 2000 && parsedYear <= 2099
        ? parsedYear
        : undefined;
    const parsedMax = parseInt(newMaxMarks.trim(), 10);
    const validMax =
      Number.isFinite(parsedMax) && parsedMax > 0 && parsedMax <= 200 ? parsedMax : defaultMaxMarks;

    const record: SubjectPaperRecord = {
      id: `${subjectId}_custom_${Date.now().toString(36)}`,
      label: trimmedLabel,
      year: validYear,
      kind: newKind,
      status: 'none',
      maxMarks: validMax,
    };

    savePapers([record, ...papers]);
    setNewLabel('');
    setFormError('');
    setIsAddOpen(false);
  };

  const handleRestoreDefaults = () => {
    const defaults = getDefaultPapersForSubject(subjectId);
    const existingById = new Map(papers.map((p) => [p.id, p]));
    const customOnly = papers.filter((p) => !defaults.some((d) => d.id === p.id));
    const mergedDefaults = defaults.map((d) => existingById.get(d.id) || d);
    savePapers([...customOnly, ...mergedDefaults]);
  };

  const isDefaultId = (id: string) => {
    return Array.from(DEFAULT_PAPER_IDS).some((suffix) => id === `${subjectId}_${suffix}`);
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0"
            style={{ color: subjectColor }}
          >
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
              Full Board Papers &amp; PYQs
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate font-mono tabular-nums">
              {summary.solved}/{summary.total} solved
              {summary.inProg > 0 ? ` · ${summary.inProg} doing` : ''}
              {summary.avgRaw !== null ? ` · Avg ${summary.avgRaw}/${defaultMaxMarks}` : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {summary.total > 0 && (
            <div className="hidden sm:block w-16 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-color)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round((summary.solved / summary.total) * 100)}%`,
                  backgroundColor: subjectColor,
                }}
              />
            </div>
          )}
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="px-3.5 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/30 space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[11px] text-[var(--text-secondary)]">
              Track full-syllabus {localizedSubject} question papers &amp; scores separately from chapters.
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {papers.length < 6 && (
                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restore Defaults</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isGuestLocked) {
                    onCompleteProfile?.();
                    return;
                  }
                  setIsAddOpen((v) => !v);
                  setFormError('');
                }}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-primary)]/60 hover:border-[var(--accent-primary)] text-[var(--accent-primary)] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Paper</span>
              </button>
            </div>
          </div>

          {isAddOpen && (
            <form
              onSubmit={handleAddPaper}
              className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/45 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Add {localizedSubject} Paper
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddOpen(false);
                    setFormError('');
                  }}
                  aria-label="Close add paper form"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => {
                    setNewLabel(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Paper name (e.g. Pre-Board Set 2)"
                  aria-label="Paper name"
                  className="sm:col-span-5 h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as SubjectPaperKind)}
                  aria-label="Paper type"
                  className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
                >
                  <option value="pyq">PYQ</option>
                  <option value="sqp">Sample Paper</option>
                  <option value="preboard">Pre-Board</option>
                  <option value="custom">Custom</option>
                </select>
                <input
                  type="number"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  placeholder="Year"
                  aria-label="Paper year"
                  className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] font-mono tabular-nums focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <input
                  type="number"
                  value={newMaxMarks}
                  onChange={(e) => setNewMaxMarks(e.target.value)}
                  placeholder="Marks"
                  aria-label="Maximum marks"
                  className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] font-mono tabular-nums focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              {formError && <p className="text-[11px] font-semibold text-rose-400">{formError}</p>}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold cursor-pointer hover:opacity-90"
                >
                  Save Paper
                </button>
              </div>
            </form>
          )}

          <div className="space-y-1.5">
            {papers.map((paper) => {
              const cap = paper.maxMarks || defaultMaxMarks;
              const isCustom = !isDefaultId(paper.id);
              return (
                <div
                  key={paper.id}
                  className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {paper.label}
                    </div>
                    <div className="text-[10.5px] text-[var(--text-muted)] font-mono tabular-nums">
                      {PAPER_KIND_LABELS[paper.kind]}
                      {paper.year ? ` · ${paper.year}` : ''}
                      {` · ${cap} marks`}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">
                    {/* Status Selector */}
                    <div
                      role="group"
                      aria-label={`Status for ${paper.label}`}
                      className="inline-flex items-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] p-0.5 shrink-0"
                    >
                      {(
                        [
                          { id: 'none', label: 'Todo' },
                          { id: 'in_progress', label: 'Doing' },
                          { id: 'done', label: 'Solved' },
                        ] as const
                      ).map((opt) => {
                        const active = paper.status === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleStatusChange(paper.id, opt.id)}
                            className={`h-7 px-2 rounded-md text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? opt.id === 'done'
                                  ? 'bg-emerald-500/20 text-emerald-500'
                                  : opt.id === 'in_progress'
                                  ? 'bg-amber-500/20 text-amber-500'
                                  : 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional Score Input */}
                    <label className="flex items-center gap-1 h-8 px-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-mono tabular-nums shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={cap}
                        step={0.5}
                        value={typeof paper.score === 'number' ? paper.score : ''}
                        onChange={(e) => handleScoreChange(paper.id, e.target.value)}
                        placeholder="--"
                        aria-label={`Score for ${paper.label}`}
                        className="w-10 bg-transparent text-right font-bold text-[var(--text-primary)] focus:outline-none placeholder:text-[var(--text-muted)]"
                      />
                      <span className="text-[var(--text-muted)]">/{cap}</span>
                    </label>

                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeletePaper(paper.id)}
                        aria-label={`Delete ${paper.label}`}
                        className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-500/50 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
