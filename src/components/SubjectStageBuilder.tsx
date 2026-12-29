import React, { useMemo, useState, useEffect } from 'react';
import { LanguageMode, Profile, StageDefinition, SubjectOnlyStage } from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import {
  CATALOG_STAGES_OPTIONS,
  STAGE_EMOJI_OPTIONS,
  SUBJECT_ONLY_STAGE_PRESETS,
  SUBJECT_STAGE_UNIT_OPTIONS,
  getDefaultStagesForSubject,
  getStagesForSubject,
  getSubjectOnlyStagesForSubject,
  normalizeSubjectOnlyStageCount,
  resizeSubjectOnlyStageStatuses,
} from '../data/stagesCatalog';
import { DEFAULT_SELECTED_SUBJECT_IDS } from '../utils/storage';
import { getLocalizedSubjectName } from '../utils/chapterTranslations';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Copy,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';

interface SubjectStageBuilderProps {
  profile: Profile;
  onUpdateProfile?: (updatedProfile: Profile) => void;
  initialSubjectId?: string;
  initialTab?: 'chapters' | 'subject';
  onNotify?: (message: string) => void;
  language?: LanguageMode;
  compact?: boolean;
}

export const SubjectStageBuilder: React.FC<SubjectStageBuilderProps> = ({
  profile,
  onUpdateProfile,
  initialSubjectId,
  initialTab = 'chapters',
  onNotify,
  language = 'en',
  compact = false,
}) => {
  const [builderTab, setBuilderTab] = useState<'chapters' | 'subject'>(initialTab);

  useEffect(() => {
    setBuilderTab(initialTab);
  }, [initialTab]);
  const enrolledIds = useMemo(() => {
    if (Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0) {
      return profile.selectedSubjectIds;
    }
    return DEFAULT_SELECTED_SUBJECT_IDS;
  }, [profile.selectedSubjectIds]);

  const enrolledSubjects = useMemo(
    () => CLASS_10_SUBJECTS.filter((s) => enrolledIds.includes(s.id)),
    [enrolledIds]
  );

  const [activeSubjectId, setActiveSubjectId] = useState<string>(() => {
    if (initialSubjectId && enrolledSubjects.some((s) => s.id === initialSubjectId)) {
      return initialSubjectId;
    }
    return enrolledSubjects[0]?.id || 'science';
  });

  useEffect(() => {
    if (initialSubjectId && enrolledSubjects.some((s) => s.id === initialSubjectId)) {
      setActiveSubjectId(initialSubjectId);
    } else if (!enrolledSubjects.some((s) => s.id === activeSubjectId) && enrolledSubjects.length > 0) {
      setActiveSubjectId(enrolledSubjects[0].id);
    }
  }, [initialSubjectId, enrolledSubjects, activeSubjectId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddCustomOpen, setIsAddCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customShort, setCustomShort] = useState('');
  const [customEmoji, setCustomEmoji] = useState('📌');
  const [customDesc, setCustomDesc] = useState('');
  const [customError, setCustomError] = useState('');

  const [isCopyPanelOpen, setIsCopyPanelOpen] = useState(false);
  const [copyTargets, setCopyTargets] = useState<string[]>([]);

  // Subject-specific (whole-subject) stage builder state
  const [isAddCustomSubStageOpen, setIsAddCustomSubStageOpen] = useState(false);
  const [customSubName, setCustomSubName] = useState('');
  const [customSubUnit, setCustomSubUnit] = useState<string>('Paper');
  const [customSubCount, setCustomSubCount] = useState<string>('3');
  const [customSubEmoji, setCustomSubEmoji] = useState('📄');
  const [customSubError, setCustomSubError] = useState('');
  const [isCopySubPanelOpen, setIsCopySubPanelOpen] = useState(false);
  const [copySubTargets, setCopySubTargets] = useState<string[]>([]);

  const activeSubject = enrolledSubjects.find((s) => s.id === activeSubjectId) || enrolledSubjects[0];
  const activeSubjectOnlyStages = useMemo(
    () => getSubjectOnlyStagesForSubject(profile, activeSubject?.id),
    [profile, activeSubject?.id]
  );
  const activeStages = useMemo(
    () => getStagesForSubject(profile, activeSubject?.id),
    [profile, activeSubject?.id]
  );
  const isCustomForSubject = Boolean(
    activeSubject &&
      profile.subjectStages &&
      Array.isArray(profile.subjectStages[activeSubject.id]) &&
      profile.subjectStages[activeSubject.id].length > 0
  );

  // Collect any custom stages created across any subject or legacy selectedStages so they stay reusable
  const availableCustomStages = useMemo(() => {
    const catalogKeys = new Set(CATALOG_STAGES_OPTIONS.map((s) => s.key));
    const found = new Map<string, StageDefinition>();
    const scanList = (list?: StageDefinition[]) => {
      if (!Array.isArray(list)) return;
      for (const st of list) {
        if (!st || !st.key || catalogKeys.has(st.key) || st.key === 'oswaal_arihant' || st.key === 'flashcards') {
          continue;
        }
        if (!found.has(st.key)) {
          found.set(st.key, { ...st, isCompulsory: false });
        }
      }
    };
    scanList(profile.selectedStages);
    if (profile.subjectStages) {
      Object.values(profile.subjectStages).forEach(scanList);
    }
    return Array.from(found.values());
  }, [profile.selectedStages, profile.subjectStages]);

  const filteredCatalog = useMemo(() => {
    const combined = [...CATALOG_STAGES_OPTIONS, ...availableCustomStages];
    const seen = new Set<string>();
    const deduped = combined.filter((st) => {
      if (seen.has(st.key)) return false;
      seen.add(st.key);
      return true;
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deduped;
    return deduped.filter(
      (st) =>
        st.label.toLowerCase().includes(q) ||
        st.shortLabel.toLowerCase().includes(q) ||
        (st.description && st.description.toLowerCase().includes(q))
    );
  }, [availableCustomStages, searchQuery]);

  const otherEnrolledSubjects = useMemo(
    () => enrolledSubjects.filter((s) => s.id !== activeSubject?.id),
    [enrolledSubjects, activeSubject?.id]
  );

  const commitStagesForSubjects = (subjectIds: string[], nextStages: StageDefinition[]) => {
    if (!onUpdateProfile || subjectIds.length === 0) return;

    // Ensure compulsory NCERT is pinned at index 0
    const normalized: StageDefinition[] = [];
    const seen = new Set<string>();
    const ncertCatalog = CATALOG_STAGES_OPTIONS.find((s) => s.key === 'ncert')!;
    normalized.push({ ...ncertCatalog, isCompulsory: true });
    seen.add('ncert');

    for (const st of nextStages) {
      if (!st || !st.key || seen.has(st.key)) continue;
      normalized.push({
        ...st,
        isCompulsory: false,
      });
      seen.add(st.key);
    }

    const updatedMap: Record<string, StageDefinition[]> = {
      ...(profile.subjectStages || {}),
    };
    for (const sid of subjectIds) {
      updatedMap[sid] = normalized.map((s) => ({ ...s }));
    }
    onUpdateProfile({
      ...profile,
      subjectStages: updatedMap,
    });
  };

  const notify = (msg: string) => {
    onNotify?.(msg);
  };

  const handleToggleStage = (stage: StageDefinition) => {
    if (!activeSubject) return;
    if (stage.key === 'ncert') {
      notify('NCERT is compulsory as Stage #1 for every subject.');
      return;
    }
    const exists = activeStages.some((s) => s.key === stage.key);
    const subName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);
    if (exists) {
      const next = activeStages.filter((s) => s.key !== stage.key);
      commitStagesForSubjects([activeSubject.id], next);
      notify(`Removed "${stage.shortLabel}" from ${subName}`);
    } else {
      const next = [...activeStages, { ...stage, isCompulsory: false }];
      commitStagesForSubjects([activeSubject.id], next);
      notify(`Added "${stage.shortLabel}" to ${subName}`);
    }
  };

  const handleMoveStage = (index: number, direction: -1 | 1) => {
    if (!activeSubject) return;
    // Index 0 (NCERT) stays pinned at top
    if (index <= 0) return;
    const targetIdx = index + direction;
    if (targetIdx <= 0 || targetIdx >= activeStages.length) return;
    const next = [...activeStages];
    const [item] = next.splice(index, 1);
    next.splice(targetIdx, 0, item);
    commitStagesForSubjects([activeSubject.id], next);
  };

  const handleRemoveStage = (key: string) => {
    if (!activeSubject) return;
    if (key === 'ncert') {
      notify('NCERT is compulsory as Stage #1.');
      return;
    }
    const removed = activeStages.find((s) => s.key === key);
    const next = activeStages.filter((s) => s.key !== key);
    commitStagesForSubjects([activeSubject.id], next);
    if (removed) {
      notify(`Removed "${removed.shortLabel}"`);
    }
  };

  const handleResetDefaults = () => {
    if (!activeSubject) return;
    const defaults = getDefaultStagesForSubject(activeSubject.id);
    commitStagesForSubjects([activeSubject.id], defaults);
    const subName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);
    notify(`Reset ${subName} to CBSE default stages (${defaults.length})`);
  };

  const handleAddCustomStage = () => {
    if (!activeSubject) return;
    const trimmedName = customName.trim();
    if (!trimmedName) {
      setCustomError('Enter a stage name first.');
      return;
    }
    const normalizedLower = trimmedName.toLowerCase();
    const isDuplicate =
      activeStages.some((s) => s.label.trim().toLowerCase() === normalizedLower) ||
      CATALOG_STAGES_OPTIONS.some((s) => s.label.trim().toLowerCase() === normalizedLower);
    if (isDuplicate) {
      setCustomError('A stage with that name already exists.');
      return;
    }

    const shortLabel = customShort.trim() || trimmedName.slice(0, 14);
    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 20);
    const newStage: StageDefinition = {
      key: `custom_${slug || 'stage'}_${Date.now().toString(36)}`,
      label: trimmedName,
      shortLabel,
      description: customDesc.trim() || `${trimmedName} practice and mastery`,
      emoji: customEmoji || '📌',
      icon: 'Bookmark',
      isCompulsory: false,
    };

    commitStagesForSubjects([activeSubject.id], [...activeStages, newStage]);
    setCustomName('');
    setCustomShort('');
    setCustomDesc('');
    setCustomError('');
    setIsAddCustomOpen(false);
    const subName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);
    notify(`Added "${shortLabel}" to ${subName}`);
  };

  const handleToggleCopyTarget = (subjectId: string) => {
    setCopyTargets((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  const handleApplyToTargets = () => {
    if (!activeSubject || copyTargets.length === 0) return;
    commitStagesForSubjects(copyTargets, activeStages);
    const count = copyTargets.length;
    setCopyTargets([]);
    setIsCopyPanelOpen(false);
    notify(`Applied ${activeStages.length} stages to ${count} other subject${count > 1 ? 's' : ''}`);
  };

  // --- Subject-Specific (Whole-Subject) Auto-Numbered Stages Handlers ---
  const commitSubjectOnlyStages = (subjectId: string, nextList: SubjectOnlyStage[]) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      subjectOnlyStages: {
        ...(profile.subjectOnlyStages || {}),
        [subjectId]: nextList,
      },
    });
  };

  const handleToggleSubjectOnlyPreset = (preset: (typeof SUBJECT_ONLY_STAGE_PRESETS)[number]) => {
    if (!activeSubject) return;
    const exists = activeSubjectOnlyStages.some((st) => st.key === preset.key);
    const subName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);
    if (exists) {
      commitSubjectOnlyStages(
        activeSubject.id,
        activeSubjectOnlyStages.filter((st) => st.key !== preset.key)
      );
      notify(`Removed "${preset.label}" from ${subName}`);
    } else {
      const next: SubjectOnlyStage = {
        key: preset.key,
        label: preset.label,
        unitLabel: preset.unitLabel,
        emoji: preset.emoji,
        count: preset.defaultCount,
        statuses: resizeSubjectOnlyStageStatuses([], preset.defaultCount),
      };
      commitSubjectOnlyStages(activeSubject.id, [...activeSubjectOnlyStages, next]);
      notify(`Added "${preset.label}" (${preset.defaultCount}) to ${subName}`);
    }
  };

  const handleUpdateSubjectOnlyCount = (stageKey: string, rawValue: string) => {
    if (!activeSubject) return;
    const parsed = parseInt(rawValue, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = normalizeSubjectOnlyStageCount(parsed, 1);
    const nextList = activeSubjectOnlyStages.map((st) => {
      if (st.key !== stageKey) return st;
      return {
        ...st,
        count: clamped,
        statuses: resizeSubjectOnlyStageStatuses(st.statuses, clamped),
      };
    });
    commitSubjectOnlyStages(activeSubject.id, nextList);
  };

  const handleRemoveSubjectOnlyStage = (stageKey: string) => {
    if (!activeSubject) return;
    const removed = activeSubjectOnlyStages.find((st) => st.key === stageKey);
    commitSubjectOnlyStages(
      activeSubject.id,
      activeSubjectOnlyStages.filter((st) => st.key !== stageKey)
    );
    if (removed) notify(`Removed "${removed.label}"`);
  };

  const handleAddCustomSubjectOnlyStage = () => {
    if (!activeSubject) return;
    const trimmed = customSubName.trim();
    if (!trimmed) {
      setCustomSubError('Enter a stage name first.');
      return;
    }
    const lower = trimmed.toLowerCase();
    if (activeSubjectOnlyStages.some((st) => st.label.trim().toLowerCase() === lower)) {
      setCustomSubError('This stage is already added for this subject.');
      return;
    }
    const count = normalizeSubjectOnlyStageCount(parseInt(customSubCount, 10), 3);
    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 20);
    const newStage: SubjectOnlyStage = {
      key: `sub_${slug || 'stage'}_${Date.now().toString(36)}`,
      label: trimmed,
      unitLabel: customSubUnit.trim() || 'Paper',
      emoji: customSubEmoji || '📄',
      count,
      statuses: resizeSubjectOnlyStageStatuses([], count),
    };
    commitSubjectOnlyStages(activeSubject.id, [...activeSubjectOnlyStages, newStage]);
    setCustomSubName('');
    setCustomSubCount('3');
    setCustomSubError('');
    setIsAddCustomSubStageOpen(false);
    const subName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);
    notify(`Added "${trimmed}" (${count}) to ${subName}`);
  };

  const handleApplySubjectOnlyToTargets = () => {
    if (!activeSubject || copySubTargets.length === 0 || !onUpdateProfile) return;
    const nextMap: Record<string, SubjectOnlyStage[]> = {
      ...(profile.subjectOnlyStages || {}),
    };
    for (const targetId of copySubTargets) {
      const existingByKey = new Map(
        (nextMap[targetId] || []).map((st) => [st.key, st])
      );
      nextMap[targetId] = activeSubjectOnlyStages.map((st) => {
        const prev = existingByKey.get(st.key);
        return {
          ...st,
          statuses: resizeSubjectOnlyStageStatuses(prev?.statuses, st.count),
        };
      });
    }
    onUpdateProfile({
      ...profile,
      subjectOnlyStages: nextMap,
    });
    const count = copySubTargets.length;
    setCopySubTargets([]);
    setIsCopySubPanelOpen(false);
    notify(`Copied subject-specific stages to ${count} other subject${count > 1 ? 's' : ''}`);
  };

  if (!activeSubject) return null;

  const activeSubjectName = getLocalizedSubjectName(activeSubject.id, activeSubject.name, language);

  return (
    <div className={compact ? 'space-y-3 min-w-0' : 'space-y-3.5 min-w-0'}>
      {/* Single-Row Scrollable Subject Selector */}
      <div
        role="tablist"
        aria-label="Choose subject to customize stages"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
      >
        {enrolledSubjects.map((sub) => {
          const isSelected = sub.id === activeSubject.id;
          const stageCount = getStagesForSubject(profile, sub.id).length;
          const subLabel = getLocalizedSubjectName(sub.id, sub.name, language);
          return (
            <button
              key={sub.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveSubjectId(sub.id);
                setCopyTargets((prev) => prev.filter((id) => id !== sub.id));
                setCustomError('');
              }}
              className={`h-9 px-3 rounded-xl border text-xs font-bold flex items-center gap-2 shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isSelected ? 'currentColor' : sub.color }}
              />
              <span>{subLabel}</span>
              <span
                className={`font-mono tabular-nums text-[10px] ${
                  isSelected ? 'opacity-90' : 'text-[var(--text-muted)]'
                }`}
              >
                {stageCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chapter Stages vs Subject-Specific Stages Switcher */}
      <div
        role="tablist"
        aria-label="Stage customization mode"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={builderTab === 'chapters'}
          onClick={() => setBuilderTab('chapters')}
          className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer truncate ${
            builderTab === 'chapters'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border border-[var(--border-color)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          Chapter Stages ({activeStages.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={builderTab === 'subject'}
          onClick={() => setBuilderTab('subject')}
          className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer truncate ${
            builderTab === 'subject'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border border-[var(--border-color)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          Subject-Specific ({activeSubjectOnlyStages.length})
        </button>
      </div>

      {builderTab === 'subject' ? (
        <div className="space-y-3 min-w-0">
          {/* Header summary & Copy to Others */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="min-w-0 text-xs text-[var(--text-secondary)]">
              <span className="font-extrabold text-[var(--text-primary)]">{activeSubjectName}</span>
              <span aria-hidden="true"> · </span>
              <span>Whole-subject stages with auto-numbered items (Paper 1, Paper 2, ...)</span>
            </div>
            {otherEnrolledSubjects.length > 0 && activeSubjectOnlyStages.length > 0 && (
              <button
                type="button"
                onClick={() => setIsCopySubPanelOpen((v) => !v)}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Copy className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span>Copy to Others</span>
              </button>
            )}
          </div>

          {isCopySubPanelOpen && otherEnrolledSubjects.length > 0 && (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Copy {activeSubjectName} subject-specific stages to:
                </span>
                <button
                  type="button"
                  onClick={() => setIsCopySubPanelOpen(false)}
                  aria-label="Close copy panel"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {otherEnrolledSubjects.map((sub) => {
                  const checked = copySubTargets.includes(sub.id);
                  const label = getLocalizedSubjectName(sub.id, sub.name, language);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() =>
                        setCopySubTargets((prev) =>
                          prev.includes(sub.id)
                            ? prev.filter((id) => id !== sub.id)
                            : [...prev, sub.id]
                        )
                      }
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setCopySubTargets(
                      copySubTargets.length === otherEnrolledSubjects.length
                        ? []
                        : otherEnrolledSubjects.map((s) => s.id)
                    )
                  }
                  className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {copySubTargets.length === otherEnrolledSubjects.length ? 'Clear all' : 'Select all'}
                </button>
                <button
                  type="button"
                  disabled={copySubTargets.length === 0}
                  onClick={handleApplySubjectOnlyToTargets}
                  className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply ({copySubTargets.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* Selected Subject-Specific Stages with inline Count Input & Auto-Numbering Preview */}
          {activeSubjectOnlyStages.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Selected for {activeSubjectName}
              </div>
              {activeSubjectOnlyStages.map((st) => {
                const previewItems =
                  st.count <= 4
                    ? Array.from({ length: st.count }, (_, i) => `${st.unitLabel} ${i + 1}`).join(', ')
                    : `${st.unitLabel} 1, ${st.unitLabel} 2, ... ${st.unitLabel} ${st.count}`;
                return (
                  <div
                    key={st.key}
                    className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="text-sm shrink-0 mt-0.5" aria-hidden="true">
                        {st.emoji || '📄'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {st.label}
                        </div>
                        <div className="text-[10.5px] text-[var(--text-muted)] font-mono truncate">
                          {previewItems}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="flex items-center gap-1.5 h-8 px-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)]">
                        <span>Count</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={st.count}
                          onChange={(e) => handleUpdateSubjectOnlyCount(st.key, e.target.value)}
                          aria-label={`Number of ${st.label}`}
                          className="w-12 bg-transparent text-right font-mono font-bold tabular-nums text-[var(--text-primary)] focus:outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubjectOnlyStage(st.key)}
                        aria-label={`Remove ${st.label}`}
                        className="w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-400 hover:border-rose-500/60 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Presets & Add Custom */}
          <div className="space-y-2 pt-1 border-t border-[var(--border-color)]">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Select Whole-Subject Stages
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddCustomSubStageOpen((v) => !v);
                  setCustomSubError('');
                }}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/60 hover:border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Stage</span>
              </button>
            </div>

            {isAddCustomSubStageOpen && (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/50 space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Add custom subject-specific stage
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddCustomSubStageOpen(false);
                      setCustomSubError('');
                    }}
                    aria-label="Close custom subject stage form"
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={customSubName}
                    onChange={(e) => {
                      setCustomSubName(e.target.value);
                      if (customSubError) setCustomSubError('');
                    }}
                    placeholder="e.g. Board Mock Paper"
                    aria-label="Custom subject stage name"
                    className="sm:col-span-6 h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <select
                    value={customSubUnit}
                    onChange={(e) => setCustomSubUnit(e.target.value)}
                    aria-label="Label prefix for numbering"
                    className="sm:col-span-3 h-9 px-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
                  >
                    {SUBJECT_STAGE_UNIT_OPTIONS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit} 1, 2...
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={customSubCount}
                    onChange={(e) => setCustomSubCount(e.target.value)}
                    placeholder="Count"
                    aria-label="How many to solve"
                    className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-mono tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 flex-wrap max-h-14 overflow-y-auto p-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                  {STAGE_EMOJI_OPTIONS.slice(0, 16).map((emo) => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() => setCustomSubEmoji(emo)}
                      aria-label={`Choose emoji ${emo}`}
                      className={`w-7 h-7 rounded-md text-sm flex items-center justify-center cursor-pointer transition-colors ${
                        customSubEmoji === emo
                          ? 'bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]'
                          : 'hover:bg-[var(--bg-elevated)] border border-transparent'
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>

                {customSubError && (
                  <p className="text-[11px] font-semibold text-rose-400">{customSubError}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddCustomSubjectOnlyStage}
                    className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] font-bold text-xs cursor-pointer hover:opacity-90"
                  >
                    Add Stage
                  </button>
                </div>
              </div>
            )}

            <div className={`${compact ? 'max-h-60' : 'max-h-72'} overflow-y-auto space-y-1.5 pr-1`}>
              {SUBJECT_ONLY_STAGE_PRESETS.map((preset) => {
                const selected = activeSubjectOnlyStages.find((st) => st.key === preset.key);
                const isActive = Boolean(selected);
                return (
                  <div
                    key={preset.key}
                    className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]/55'
                        : 'bg-[var(--bg-elevated)]/70 border-[var(--border-color)] hover:border-[var(--accent-primary)]/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubjectOnlyPreset(preset)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {isActive ? (
                        <CheckSquare className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className="text-sm shrink-0" aria-hidden="true">
                        {preset.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {preset.label}
                        </div>
                        <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                          {preset.description}
                        </div>
                      </div>
                    </button>

                    {isActive && selected && (
                      <label className="flex items-center gap-1 h-7 px-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[10.5px] font-mono tabular-nums shrink-0">
                        <span className="text-[var(--text-muted)]">Qty</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={selected.count}
                          onChange={(e) => handleUpdateSubjectOnlyCount(preset.key, e.target.value)}
                          aria-label={`Count for ${preset.label}`}
                          className="w-10 bg-transparent text-right font-bold text-[var(--text-primary)] focus:outline-none"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
      <>
      {/* Subject Summary & Quick Actions */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="min-w-0 text-xs text-[var(--text-secondary)]">
          <span className="font-extrabold text-[var(--text-primary)]">{activeSubjectName}</span>
          <span aria-hidden="true"> · </span>
          <span className="font-mono tabular-nums">{activeStages.length} stages</span>
          <span aria-hidden="true"> · </span>
          <span>{isCustomForSubject ? 'Custom list' : 'CBSE default'}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {otherEnrolledSubjects.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCopyPanelOpen((v) => !v)}
              className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span>Copy to Others</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Apply to Other Subjects Drawer */}
      {isCopyPanelOpen && otherEnrolledSubjects.length > 0 && (
        <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Copy {activeSubjectName} stages to:
            </span>
            <button
              type="button"
              onClick={() => setIsCopyPanelOpen(false)}
              aria-label="Close copy panel"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {otherEnrolledSubjects.map((sub) => {
              const checked = copyTargets.includes(sub.id);
              const label = getLocalizedSubjectName(sub.id, sub.name, language);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleToggleCopyTarget(sub.id)}
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setCopyTargets(
                  copyTargets.length === otherEnrolledSubjects.length
                    ? []
                    : otherEnrolledSubjects.map((s) => s.id)
                )
              }
              className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {copyTargets.length === otherEnrolledSubjects.length ? 'Clear all' : 'Select all'}
            </button>
            <button
              type="button"
              disabled={copyTargets.length === 0}
              onClick={handleApplyToTargets}
              className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply ({copyTargets.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Active Ordered Stages for Selected Subject */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Active Study Order for {activeSubjectName}
        </div>
        <div className="space-y-1.5">
          {activeStages.map((stage, idx) => {
            const isPinned = stage.key === 'ncert';
            const canMoveUp = !isPinned && idx > 1;
            const canMoveDown = !isPinned && idx < activeStages.length - 1;
            return (
              <div
                key={stage.key}
                className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--text-muted)] w-5 text-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm shrink-0" aria-hidden="true">
                    {stage.emoji || '📖'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {stage.label}
                      </span>
                      {isPinned && (
                        <span className="text-[10px] font-semibold text-emerald-500 shrink-0 whitespace-nowrap">
                          · Compulsory
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isPinned ? (
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-500"
                      title="NCERT is compulsory as Stage #1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!canMoveUp}
                        onClick={() => handleMoveStage(idx, -1)}
                        aria-label={`Move ${stage.shortLabel} up`}
                        className="w-7 h-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!canMoveDown}
                        onClick={() => handleMoveStage(idx, 1)}
                        aria-label={`Move ${stage.shortLabel} down`}
                        className="w-7 h-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveStage(stage.key)}
                        aria-label={`Remove ${stage.shortLabel}`}
                        className="w-7 h-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-400 hover:border-rose-500/60 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add from Curated Catalog or Create Custom */}
      <div className="space-y-2 pt-1 border-t border-[var(--border-color)]">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Map Work, Numericals, PYQ, CBQ..."
              aria-label="Search study stages"
              className="w-full h-9 pl-8 pr-7 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear stage search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsAddCustomOpen((v) => !v);
              setCustomError('');
            }}
            className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/60 hover:border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Custom Stage</span>
          </button>
        </div>

        {isAddCustomOpen && (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/50 space-y-2 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Create custom stage for {activeSubjectName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsAddCustomOpen(false);
                  setCustomError('');
                }}
                aria-label="Close custom stage form"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => {
                  setCustomName(e.target.value);
                  if (customError) setCustomError('');
                }}
                placeholder="Stage name (e.g. Map Practice)"
                aria-label="Custom stage name"
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <input
                type="text"
                value={customShort}
                onChange={(e) => setCustomShort(e.target.value)}
                placeholder="Short label (e.g. Maps)"
                aria-label="Custom stage short label"
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 flex-wrap max-h-16 overflow-y-auto p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
              {STAGE_EMOJI_OPTIONS.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => setCustomEmoji(emo)}
                  aria-label={`Choose emoji ${emo}`}
                  className={`w-7 h-7 rounded-md text-sm flex items-center justify-center cursor-pointer transition-colors ${
                    customEmoji === emo
                      ? 'bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]'
                      : 'hover:bg-[var(--bg-elevated)] border border-transparent'
                  }`}
                >
                  {emo}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Short note (optional)"
              aria-label="Custom stage description"
              className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />

            {customError && (
              <p className="text-[11px] font-semibold text-rose-400">{customError}</p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddCustomStage}
                className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] font-bold text-xs cursor-pointer hover:opacity-90"
              >
                Add Stage
              </button>
            </div>
          </div>
        )}

        <div className={`${compact ? 'max-h-56' : 'max-h-64'} overflow-y-auto space-y-1.5 pr-1`}>
          {filteredCatalog.map((st) => {
            const isActive = activeStages.some((s) => s.key === st.key);
            const isLocked = st.key === 'ncert';
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => handleToggleStage(st)}
                className={`w-full text-left px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                  isLocked
                    ? 'bg-[var(--bg-elevated)] border-emerald-500/45 cursor-default'
                    : isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]/55 cursor-pointer'
                    : 'bg-[var(--bg-elevated)]/70 border-[var(--border-color)] hover:border-[var(--accent-primary)]/40 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-sm shrink-0" aria-hidden="true">
                    {st.emoji || '📖'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {st.label}
                    </div>
                    {st.description && (
                      <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {st.description}
                      </div>
                    )}
                  </div>
                </div>
                <div className="shrink-0 flex items-center">
                  {isLocked ? (
                    <span className="text-[10px] font-bold text-emerald-500 whitespace-nowrap">
                      Compulsory
                    </span>
                  ) : isActive ? (
                    <CheckSquare className="w-4 h-4 text-[var(--accent-primary)]" />
                  ) : (
                    <Square className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </div>
              </button>
            );
          })}
          {filteredCatalog.length === 0 && (
            <p className="text-xs text-[var(--text-muted)] text-center py-3">
              No matching stages. Click Custom Stage to create your own.
            </p>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
};
