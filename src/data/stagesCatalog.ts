import { StageDefinition, StageStatus, SubjectOnlyStage } from '../types/tracker';

/**
 * Built-in Standard 4 Default Stages (clean names, no brackets, no reference book brands)
 */
export const DEFAULT_STAGES_CONFIG: StageDefinition[] = [
  {
    key: 'ncert',
    label: 'NCERT Textbook Exercises & Intext',
    shortLabel: 'NCERT',
    description: 'NCERT reading, back exercise problems, and intext questions solved',
    icon: 'BookOpen',
    emoji: '📖',
    isCompulsory: true,
  },
  {
    key: 'ref_book',
    label: 'Reference Book Study',
    shortLabel: 'Ref Book',
    description: 'Additional practice questions, solved examples, and concept reinforcement',
    icon: 'BookMarked',
    emoji: '📚',
    isCompulsory: true,
  },
  {
    key: 'pyq',
    label: 'Previous Year Questions',
    shortLabel: 'PYQ ⏳',
    description: 'Past 10-year CBSE board papers topic-wise practice',
    icon: 'History',
    emoji: '⏳',
  },
  {
    key: 'worksheet',
    label: 'Worksheet & Daily Practice',
    shortLabel: 'Worksheet',
    description: 'Topic-wise worksheet problem sets, daily practice problems & homework',
    icon: 'FileText',
    emoji: '📝',
  },
];

/**
 * Comprehensive Catalog of CBSE Class 10 Study References & Milestones
 */
export const CATALOG_STAGES_OPTIONS: StageDefinition[] = [
  {
    key: 'ncert',
    label: 'NCERT Textbook Intext & Exercises',
    shortLabel: 'NCERT',
    description: 'Official NCERT textbook concepts, intext questions & exercise solutions',
    icon: 'BookOpen',
    emoji: '📖',
    isCompulsory: true,
  },
  {
    key: 'ref_book',
    label: 'Reference Books Study',
    shortLabel: 'Ref Book',
    description: 'Extra solved examples, chapter exercises, and concept reinforcement',
    icon: 'BookMarked',
    emoji: '📚',
    isCompulsory: true,
  },
  {
    key: 'pyq',
    label: 'Previous Year Questions',
    shortLabel: 'PYQ ⏳',
    description: 'Past 10-year CBSE board question papers & recurrent question patterns',
    icon: 'History',
    emoji: '⏳',
  },
  {
    key: 'cbq',
    label: 'Competency Based Questions',
    shortLabel: 'CBQ 🎯',
    description: '50% board weightage competency questions, case studies & assertion-reasoning',
    icon: 'Target',
    emoji: '🎯',
  },
  {
    key: 'exemplar',
    label: 'NCERT Exemplar Problems',
    shortLabel: 'Exemplar',
    description: 'Higher-Order Thinking Skills questions and exemplar depth',
    icon: 'BookMarked',
    emoji: '📘',
  },
  {
    key: 'worksheet',
    label: 'Topic-Wise Worksheets & Daily Practice',
    shortLabel: 'Worksheet',
    description: 'Practice problem sheets, extra questions, and chapter exercise sheets',
    icon: 'FileText',
    emoji: '📝',
  },
  {
    key: 'oneshot_lecture',
    label: 'One-Shot Revision Lecture Notes',
    shortLabel: 'One-Shot 💡',
    description: 'Full chapter one-shot revision summary or teacher lecture notes',
    icon: 'Play',
    emoji: '💡',
  },
  {
    key: 'mindmap_formula',
    label: 'Formula Sheet & Mind Maps',
    shortLabel: 'Formula Sheet 🧠',
    description: 'Self-handwritten formula sheet, cheat sheet, and visual mind map',
    icon: 'Brain',
    emoji: '🧠',
  },
  {
    key: 'lab_practical',
    label: 'Lab Manual & Practicals',
    shortLabel: 'Lab Manual 🔬',
    description: 'Science experiments, lab manual viva questions & mathematical constructions',
    icon: 'FlaskConical',
    emoji: '🔬',
  },
  {
    key: 'cbse_sqp',
    label: 'Official CBSE Sample Papers',
    shortLabel: 'Sample Paper 📄',
    description: 'Current academic year CBSE sample paper and official marking schemes',
    icon: 'FileCheck2',
    emoji: '📄',
  },
  {
    key: 'mock_test',
    label: 'Chapter Mock & Weekly Unit Test',
    shortLabel: 'Mock Test 📋',
    description: 'Timed pen-paper test with self-marking and score recording',
    icon: 'CheckSquare',
    emoji: '📋',
  },
  {
    key: 'mistake_notebook',
    label: 'Error Notebook & Doubt Clearing',
    shortLabel: 'Error Notebook 🔍',
    description: 'Logging mistakes made during tests and clarifying doubts',
    icon: 'Search',
    emoji: '🔍',
  },
  {
    key: 'preboard_sets',
    label: 'Pre-Board Practice Exam Sets',
    shortLabel: 'Pre-Board ✍️',
    description: 'Solving pre-board question papers under exam conditions',
    icon: 'PenTool',
    emoji: '✍️',
  },
  {
    key: 'topper_answers',
    label: 'CBSE Toppers Model Answer Sheets',
    shortLabel: 'Toppers Vault 🏆',
    description: 'Studying presentation techniques, step marking, and diagrams from top scorers',
    icon: 'Award',
    emoji: '🏆',
  },
  {
    key: 'map_work',
    label: 'Map Work & Locations',
    shortLabel: 'Map Work 🗺️',
    description: 'History & Geography CBSE board map pointing, rivers, dams, soils, and ports',
    icon: 'MapPin',
    emoji: '🗺️',
  },
  {
    key: 'numericals',
    label: 'Numericals & Derivations',
    shortLabel: 'Numericals ⚡',
    description: 'Formula-based problem sets, ray diagrams, circuits, and step-by-step derivations',
    icon: 'Calculator',
    emoji: '⚡',
  },
  {
    key: 'grammar_writing',
    label: 'Grammar & Writing Skills',
    shortLabel: 'Grammar ✍️',
    description: 'Letters, analytical paragraphs, comprehension passages, and grammar practice',
    icon: 'PenTool',
    emoji: '✍️',
  },
];

/**
 * Curated emoji options for student custom references
 */
export const STAGE_EMOJI_OPTIONS = [
  '📖', '📚', '⏳', '🎯', '📘', '📝', '💡', '🧠',
  '🔬', '📄', '📋', '⚡', '🔍', '✍️', '🏆', '💎',
  '🚀', '🌟', '🎨', '🧪', '📐', '💻', '🎒', '🎓',
  '🔔', '🥇', '👑', '🔥', '✨', '🪐', '🏅', '📌'
];

const CATALOG_BY_KEY = new Map<string, StageDefinition>(
  CATALOG_STAGES_OPTIONS.map((item) => [item.key, item])
);

function stripParentheticalAndBrands(text: string): string {
  return text
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(RD Sharma|R\.?D\.? Sharma|RS Aggarwal|R\.?S\.? Aggarwal|Lakhmir Singh|Manjit Kaur|All-in-One|All In One|Oswaal|Arihant|Educart|S\.?\s*Chand|Udaan)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*([,/·-])\s*$/g, '')
    .trim();
}

function sanitizeStageDefinition(st: StageDefinition): StageDefinition {
  const catalogMatch = CATALOG_BY_KEY.get(st.key);
  if (catalogMatch) {
    return {
      ...catalogMatch,
      isCompulsory: Boolean(catalogMatch.isCompulsory || st.isCompulsory || st.key === 'ncert' || st.key === 'ref_book'),
    };
  }
  const cleanLabel = stripParentheticalAndBrands(st.label || 'Study Stage') || 'Study Stage';
  const cleanShort = stripParentheticalAndBrands(st.shortLabel || cleanLabel) || cleanLabel;
  const cleanDesc = stripParentheticalAndBrands(st.description || '');
  return {
    ...st,
    label: cleanLabel,
    shortLabel: cleanShort,
    description: cleanDesc,
  };
}

/**
 * Returns active stages for a profile strictly in priority order:
 * #1 Compulsory NCERT -> #2 Compulsory Reference Book -> exact user-selected stages (3rd onward).
 * Never re-adds unselected optional stages like worksheet.
 */
export function getProfileStages(profile?: { selectedStages?: StageDefinition[] } | null): StageDefinition[] {
  if (profile && Array.isArray(profile.selectedStages) && profile.selectedStages.length > 0) {
    const ncertOption = { ...(CATALOG_BY_KEY.get('ncert') || DEFAULT_STAGES_CONFIG[0]), isCompulsory: true };
    const refBookOption = { ...(CATALOG_BY_KEY.get('ref_book') || DEFAULT_STAGES_CONFIG[1]), isCompulsory: true };
    const normalized: StageDefinition[] = [];
    const seen = new Set<string>();

    for (const st of profile.selectedStages) {
      if (!st || !st.key || st.key === 'flashcards') {
        continue;
      }
      if (st.key === 'oswaal_arihant') {
        if (!seen.has('ref_book')) {
          normalized.push(refBookOption);
          seen.add('ref_book');
        }
        continue;
      }
      if (!seen.has(st.key)) {
        normalized.push(sanitizeStageDefinition(st));
        seen.add(st.key);
      }
    }

    // Ensure both NCERT (#1) and Reference Books (#2) are always present and compulsory
    if (!seen.has('ncert')) {
      normalized.unshift(ncertOption);
      seen.add('ncert');
    }
    if (!seen.has('ref_book')) {
      const ncertIdx = normalized.findIndex((s) => s.key === 'ncert');
      normalized.splice(ncertIdx + 1, 0, refBookOption);
      seen.add('ref_book');
    }

    return sortStagesByPriority(normalized);
  }
  return sortStagesByPriority(DEFAULT_STAGES_CONFIG);
}

/**
 * Global Stage-Wise Study Priority Order:
 * 1) Compulsory NCERT ('ncert')
 * 2) Compulsory Reference Book ('ref_book')
 * 3+) User-selected study stages in the exact order selected by the user
 */
export const STAGE_IMPORTANCE_ORDER: readonly string[] = [
  'ncert',
  'ref_book',
];

export function getStagePriorityRank(stageKey: string, fallbackIndex = 0): number {
  if (stageKey === 'ncert') return 0;
  if (stageKey === 'ref_book') return 1;
  return 100 + fallbackIndex;
}

export function sortStagesByPriority(stages: StageDefinition[]): StageDefinition[] {
  return stages
    .map((stage, index) => ({ stage, index }))
    .sort((a, b) => {
      const rankDiff =
        getStagePriorityRank(a.stage.key, a.index) -
        getStagePriorityRank(b.stage.key, b.index);
      return rankDiff !== 0 ? rankDiff : a.index - b.index;
    })
    .map((entry) => entry.stage);
}

/**
 * Smart CBSE Class 10 default stage keys per subject.
 * Chapter-level PYQ is intentionally optional so students solving full board papers
 * can keep chapter rows focused and track full papers inside the subject's Papers drawer.
 */
const SUBJECT_DEFAULT_STAGE_KEYS: Record<string, readonly string[]> = {
  science: ['ncert', 'ref_book', 'numericals', 'cbq', 'lab_practical', 'worksheet'],
  maths: ['ncert', 'ref_book', 'exemplar', 'mindmap_formula', 'cbq', 'worksheet'],
  sst: ['ncert', 'ref_book', 'map_work', 'cbq', 'worksheet'],
  english: ['ncert', 'ref_book', 'grammar_writing', 'worksheet'],
  hindi_b: ['ncert', 'ref_book', 'grammar_writing', 'worksheet'],
  marathi: ['ncert', 'ref_book', 'grammar_writing', 'worksheet'],
  it_402: ['ncert', 'ref_book', 'lab_practical', 'cbq'],
};

const FALLBACK_SUBJECT_STAGE_KEYS: readonly string[] = ['ncert', 'ref_book', 'cbq', 'worksheet'];

export function getDefaultStagesForSubject(subjectId: string): StageDefinition[] {
  const keys = SUBJECT_DEFAULT_STAGE_KEYS[subjectId] || FALLBACK_SUBJECT_STAGE_KEYS;
  const resolved: StageDefinition[] = [];
  for (const key of keys) {
    const found = CATALOG_BY_KEY.get(key);
    if (found) {
      resolved.push({
        ...found,
        isCompulsory: key === 'ncert',
      });
    }
  }
  return resolved.length > 0 ? resolved : [{ ...DEFAULT_STAGES_CONFIG[0], isCompulsory: true }];
}

/**
 * Returns the exact ordered study stages for a specific subject:
 * 1) If the student customized `profile.subjectStages[subjectId]`, use that exact order
 *    (keeping NCERT compulsory #1 while letting every other stage be added, removed, or reordered freely).
 * 2) Otherwise, if the profile has legacy global `selectedStages`, preserve them for zero data loss.
 * 3) Otherwise, return smart CBSE defaults tailored to that subject.
 */
export function getStagesForSubject(
  profile?: {
    selectedStages?: StageDefinition[];
    subjectStages?: Record<string, StageDefinition[]>;
  } | null,
  subjectId?: string
): StageDefinition[] {
  if (subjectId && profile?.subjectStages && Array.isArray(profile.subjectStages[subjectId]) && profile.subjectStages[subjectId].length > 0) {
    const ncertOption: StageDefinition = {
      ...(CATALOG_BY_KEY.get('ncert') || DEFAULT_STAGES_CONFIG[0]),
      isCompulsory: true,
    };
    const seen = new Set<string>();
    const out: StageDefinition[] = [];
    for (const raw of profile.subjectStages[subjectId]) {
      if (!raw || !raw.key || raw.key === 'flashcards') continue;
      if (raw.key === 'oswaal_arihant') {
        if (!seen.has('ref_book')) {
          const ref = CATALOG_BY_KEY.get('ref_book');
          if (ref) {
            out.push({ ...ref, isCompulsory: false });
            seen.add('ref_book');
          }
        }
        continue;
      }
      if (!seen.has(raw.key)) {
        const cleaned = sanitizeStageDefinition(raw);
        out.push({
          ...cleaned,
          isCompulsory: raw.key === 'ncert',
        });
        seen.add(raw.key);
      }
    }
    if (!seen.has('ncert')) {
      out.unshift(ncertOption);
    } else {
      const ncertIdx = out.findIndex((s) => s.key === 'ncert');
      if (ncertIdx > 0) {
        const [ncertItem] = out.splice(ncertIdx, 1);
        out.unshift({ ...ncertItem, isCompulsory: true });
      }
    }
    return out;
  }

  if (profile && Array.isArray(profile.selectedStages) && profile.selectedStages.length > 0) {
    return getProfileStages(profile);
  }

  if (subjectId) {
    return getDefaultStagesForSubject(subjectId);
  }

  return sortStagesByPriority(DEFAULT_STAGES_CONFIG);
}

export interface SubjectOnlyStagePreset {
  key: string;
  label: string;
  unitLabel: string;
  emoji: string;
  defaultCount: number;
  description: string;
}

export const SUBJECT_ONLY_STAGE_PRESETS: SubjectOnlyStagePreset[] = [
  {
    key: 'sqp',
    label: 'Sample Question Paper',
    unitLabel: 'Paper',
    emoji: '📄',
    defaultCount: 5,
    description: 'Official CBSE & practice sample papers (Paper 1, Paper 2, ...)',
  },
  {
    key: 'pyq_full',
    label: 'Previous Year Question Paper (PYQ)',
    unitLabel: 'Paper',
    emoji: '📜',
    defaultCount: 5,
    description: 'Full-syllabus past board exam papers (Paper 1, Paper 2, ...)',
  },
  {
    key: 'preboard',
    label: 'Pre-Board Paper',
    unitLabel: 'Paper',
    emoji: '🏫',
    defaultCount: 2,
    description: 'School & full-syllabus pre-board exam papers',
  },
  {
    key: 'full_mock',
    label: 'Full Syllabus Mock Test',
    unitLabel: 'Test',
    emoji: '⏱️',
    defaultCount: 3,
    description: 'Timed 3-hour full-subject self-tests',
  },
  {
    key: 'model_paper',
    label: 'Model Test Paper',
    unitLabel: 'Paper',
    emoji: '📝',
    defaultCount: 3,
    description: 'Reference book model question papers',
  },
  {
    key: 'case_study_set',
    label: 'Case-Based & Competency Set',
    unitLabel: 'Set',
    emoji: '🧩',
    defaultCount: 3,
    description: 'Mixed competency & case-study practice sets',
  },
  {
    key: 'formula_sheet',
    label: 'Formula / Mind-Map Revision Sheet',
    unitLabel: 'Sheet',
    emoji: '🧠',
    defaultCount: 2,
    description: 'Whole-subject quick recall & formula sheets',
  },
  {
    key: 'map_drill',
    label: 'Complete Map Work Drill',
    unitLabel: 'Set',
    emoji: '🗺️',
    defaultCount: 3,
    description: 'Full India map location & labelling sets (SST)',
  },
  {
    key: 'grammar_writing_set',
    label: 'Grammar & Writing Practice Set',
    unitLabel: 'Set',
    emoji: '✍️',
    defaultCount: 3,
    description: 'Integrated grammar, letters & analytical paragraph sets',
  },
  {
    key: 'practical_lab',
    label: 'Practical / Lab Manual',
    unitLabel: 'Set',
    emoji: '🔬',
    defaultCount: 2,
    description: 'Whole-subject practical files, viva & lab exercises',
  },
];

export const SUBJECT_STAGE_UNIT_OPTIONS = ['Paper', 'Set', 'Test', 'Sheet'] as const;

export function normalizeSubjectOnlyStageCount(raw: number, fallback = 1): number {
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(1, Math.min(50, Math.round(raw)));
}

export function resizeSubjectOnlyStageStatuses(
  existing: StageStatus[] | undefined,
  nextCount: number
): StageStatus[] {
  const safeCount = normalizeSubjectOnlyStageCount(nextCount, 1);
  const src = Array.isArray(existing) ? existing : [];
  const next: StageStatus[] = [];
  for (let i = 0; i < safeCount; i++) {
    const val = src[i];
    next.push(val === 'done' || val === 'in_progress' ? val : 'none');
  }
  return next;
}

export function getSubjectOnlyStagesForSubject(
  profile?: { subjectOnlyStages?: Record<string, SubjectOnlyStage[]> } | null,
  subjectId?: string
): SubjectOnlyStage[] {
  if (!subjectId) return [];
  const stored = profile?.subjectOnlyStages?.[subjectId];
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((st) => st && typeof st.key === 'string' && typeof st.label === 'string')
    .map((st) => {
      const count = normalizeSubjectOnlyStageCount(st.count, 1);
      return {
        ...st,
        unitLabel: (st.unitLabel || 'Paper').trim() || 'Paper',
        count,
        statuses: resizeSubjectOnlyStageStatuses(st.statuses, count),
      };
    });
}

export function nextStageStatus(current: StageStatus): StageStatus {
  if (current === 'none') return 'in_progress';
  if (current === 'in_progress') return 'done';
  return 'none';
}

export function summarizeSubjectOnlyStages(stages: SubjectOnlyStage[]): {
  totalItems: number;
  doneItems: number;
  doingItems: number;
} {
  let totalItems = 0;
  let doneItems = 0;
  let doingItems = 0;
  for (const st of stages) {
    totalItems += st.count;
    for (const s of st.statuses) {
      if (s === 'done') doneItems += 1;
      else if (s === 'in_progress') doingItems += 1;
    }
  }
  return { totalItems, doneItems, doingItems };
}
