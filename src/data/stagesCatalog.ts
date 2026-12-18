import { StageDefinition } from '../types/tracker';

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
