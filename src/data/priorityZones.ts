import { PriorityZone, Profile } from '../types/tracker';
import { CLASS_10_SUBJECTS } from './chaptersData';
import { getStagesForSubject } from './stagesCatalog';
import { getAppAssetUrl } from '../utils/seoMetadata';

export const PRIORITY_ZONE_PDF_URL = getAppAssetUrl(
  'assets/aistudio/LAST_90_corrected_e4fda53e.pdf'
);

export const PRIORITY_ZONE_SUBJECT_IDS = ['science', 'maths', 'sst'] as const;

/**
 * Exact chapter-to-zone mapping from LAST_90_corrected_e4fda53e.pdf
 * Covers Class 10 Science, Mathematics, and Social Science (SST).
 * - Red Zone: High weightage & high difficulty — more practice required
 * - Yellow Zone: Medium weightage & moderate difficulty
 * - Green Zone: Normal / easy chapters with lighter board exam weightage
 */
export const ZONE_CHAPTER_MAP: Record<string, PriorityZone> = {
  // Science (13 Chapters: 6 Red, 4 Yellow, 3 Green)
  sci_ch1: 'red',
  sci_ch2: 'yellow',
  sci_ch3: 'yellow',
  sci_ch4: 'red',
  sci_ch5: 'red',
  sci_ch6: 'yellow',
  sci_ch7: 'red',
  sci_ch8: 'green',
  sci_ch9: 'red',
  sci_ch10: 'green',
  sci_ch11: 'red',
  sci_ch12: 'yellow',
  sci_ch13: 'green',

  // Mathematics (14 Chapters: 6 Red, 5 Yellow, 3 Green)
  math_ch1: 'green',
  math_ch2: 'green',
  math_ch3: 'red',
  math_ch4: 'red',
  math_ch5: 'yellow',
  math_ch6: 'red',
  math_ch7: 'yellow',
  math_ch8: 'red',
  math_ch9: 'yellow',
  math_ch10: 'yellow',
  math_ch11: 'yellow',
  math_ch12: 'red',
  math_ch13: 'red',
  math_ch14: 'green',

  // Social Science / SST (20 Board Chapters: 9 Red, 8 Yellow, 3 Green)
  sst_hist_1: 'red',
  sst_hist_2: 'red',
  sst_hist_3: 'yellow',
  sst_hist_5: 'red',
  sst_geo_1: 'yellow',
  sst_geo_2: 'green',
  sst_geo_3: 'yellow',
  sst_geo_4: 'red',
  sst_geo_5: 'yellow',
  sst_geo_6: 'yellow',
  sst_geo_7: 'green',
  sst_pol_1: 'red',
  sst_pol_2: 'red',
  sst_pol_3: 'yellow',
  sst_pol_4: 'red',
  sst_pol_5: 'green',
  sst_eco_1: 'yellow',
  sst_eco_2: 'red',
  sst_eco_3: 'red',
  sst_eco_4: 'yellow',
};

export interface PriorityZoneMeta {
  key: PriorityZone;
  order: number;
  label: string;
  shortLabel: string;
  emoji: string;
  weightageLabel: string;
  actionHint: string;
  badgeClass: string;
  filterActiveClass: string;
  barClass: string;
  cardSurfaceClass: string;
  accentTextClass: string;
}

export const PRIORITY_ZONE_META: Record<PriorityZone, PriorityZoneMeta> = {
  red: {
    key: 'red',
    order: 0,
    label: 'Red Zone',
    shortLabel: 'Red · Hard',
    emoji: '●',
    weightageLabel: 'High Weightage & Tough',
    actionHint: 'More practice, PYQs & revision required',
    badgeClass: 'bg-[var(--bg-elevated)] text-rose-400 border border-rose-500/35',
    filterActiveClass: 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] font-bold',
    barClass: 'bg-rose-500',
    cardSurfaceClass: 'bg-[var(--bg-elevated)] border-rose-500/50',
    accentTextClass: 'text-rose-400',
  },
  yellow: {
    key: 'yellow',
    order: 1,
    label: 'Yellow Zone',
    shortLabel: 'Yellow · Med',
    emoji: '●',
    weightageLabel: 'Medium Weightage',
    actionHint: 'Moderate difficulty — steady NCERT & examples',
    badgeClass: 'bg-[var(--bg-elevated)] text-amber-400 border border-amber-500/35',
    filterActiveClass: 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] font-bold',
    barClass: 'bg-amber-400',
    cardSurfaceClass: 'bg-[var(--bg-elevated)] border-amber-400/50',
    accentTextClass: 'text-amber-400',
  },
  green: {
    key: 'green',
    order: 2,
    label: 'Green Zone',
    shortLabel: 'Green · Easy',
    emoji: '●',
    weightageLabel: 'Low Weightage & Easy',
    actionHint: 'Normal chapter — quick win for easy board marks',
    badgeClass: 'bg-[var(--bg-elevated)] text-emerald-400 border border-emerald-500/35',
    filterActiveClass: 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] font-bold',
    barClass: 'bg-emerald-400',
    cardSurfaceClass: 'bg-[var(--bg-elevated)] border-emerald-500/50',
    accentTextClass: 'text-emerald-400',
  },
};

export function getChapterPriorityZone(chapterId: string): PriorityZone | undefined {
  return ZONE_CHAPTER_MAP[chapterId];
}

export function getPriorityZoneWeight(zone?: PriorityZone): number {
  if (zone === 'red') return 3;
  if (zone === 'yellow') return 2;
  if (zone === 'green') return 1;
  return 0;
}

export interface ZoneChapterEntry {
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterNo: number;
  chapterName: string;
  zone: PriorityZone;
  isCompleted: boolean;
  isInProgress: boolean;
  doneStages: number;
  totalStages: number;
}

export interface ZoneStatBucket {
  zone: PriorityZone;
  totalChapters: number;
  completedChapters: number;
  inProgressChapters: number;
  percentComplete: number;
  chapters: ZoneChapterEntry[];
}

export interface SubjectZoneSummary {
  subjectId: string;
  subjectName: string;
  color: string;
  redDone: number;
  redTotal: number;
  yellowDone: number;
  yellowTotal: number;
  greenDone: number;
  greenTotal: number;
}

export interface PriorityZoneSummary {
  hasEnrolledZoneSubjects: boolean;
  totalMappedChapters: number;
  buckets: Record<PriorityZone, ZoneStatBucket>;
  subjectBreakdown: SubjectZoneSummary[];
}

export function computeZoneSummary(
  profile: Profile,
  restrictSubjectId?: string
): PriorityZoneSummary {
  const enrolledIds =
    Array.isArray(profile.selectedSubjectIds) && profile.selectedSubjectIds.length > 0
      ? profile.selectedSubjectIds
      : ['maths', 'science', 'sst'];

  const targetSubjects = CLASS_10_SUBJECTS.filter((sub) => {
    if (!(PRIORITY_ZONE_SUBJECT_IDS as readonly string[]).includes(sub.id)) return false;
    if (!enrolledIds.includes(sub.id)) return false;
    if (restrictSubjectId && restrictSubjectId !== 'all' && sub.id !== restrictSubjectId) {
      return false;
    }
    return true;
  });

  const buckets: Record<PriorityZone, ZoneStatBucket> = {
    red: { zone: 'red', totalChapters: 0, completedChapters: 0, inProgressChapters: 0, percentComplete: 0, chapters: [] },
    yellow: { zone: 'yellow', totalChapters: 0, completedChapters: 0, inProgressChapters: 0, percentComplete: 0, chapters: [] },
    green: { zone: 'green', totalChapters: 0, completedChapters: 0, inProgressChapters: 0, percentComplete: 0, chapters: [] },
  };

  const subjectBreakdown: SubjectZoneSummary[] = [];

  for (const subject of targetSubjects) {
    const activeStages = getStagesForSubject(profile, subject.id);
    const allowedIds = profile.examSyllabus[subject.id] || [];
    const subProg = profile.progress[subject.id] || {};
    const subSummary: SubjectZoneSummary = {
      subjectId: subject.id,
      subjectName: subject.name,
      color: subject.color,
      redDone: 0,
      redTotal: 0,
      yellowDone: 0,
      yellowTotal: 0,
      greenDone: 0,
      greenTotal: 0,
    };

    for (const group of subject.groups) {
      for (const ch of group.chapters) {
        if (allowedIds.length > 0 && !allowedIds.includes(ch.id)) continue;
        const zone = ch.priorityZone || getChapterPriorityZone(ch.id);
        if (!zone) continue;

        const chProg = subProg[ch.id];
        let doneStages = 0;
        let hasInProg = false;
        for (const st of activeStages) {
          const stStatus = chProg?.stages?.[st.key];
          if (stStatus === 'done') doneStages++;
          else if (stStatus === 'in_progress') hasInProg = true;
        }
        const isCompleted =
          (activeStages.length > 0 && doneStages === activeStages.length) ||
          Boolean(chProg?.completed);
        const isInProgress = !isCompleted && (doneStages > 0 || hasInProg);

        const bucket = buckets[zone];
        bucket.totalChapters++;
        if (isCompleted) bucket.completedChapters++;
        else if (isInProgress) bucket.inProgressChapters++;

        bucket.chapters.push({
          subjectId: subject.id,
          subjectName: subject.name,
          chapterId: ch.id,
          chapterNo: ch.no,
          chapterName: ch.name,
          zone,
          isCompleted,
          isInProgress,
          doneStages,
          totalStages: activeStages.length,
        });

        if (zone === 'red') {
          subSummary.redTotal++;
          if (isCompleted) subSummary.redDone++;
        } else if (zone === 'yellow') {
          subSummary.yellowTotal++;
          if (isCompleted) subSummary.yellowDone++;
        } else {
          subSummary.greenTotal++;
          if (isCompleted) subSummary.greenDone++;
        }
      }
    }

    subjectBreakdown.push(subSummary);
  }

  (['red', 'yellow', 'green'] as PriorityZone[]).forEach((z) => {
    const b = buckets[z];
    b.percentComplete =
      b.totalChapters > 0 ? Math.round((b.completedChapters / b.totalChapters) * 100) : 0;
  });

  const totalMappedChapters =
    buckets.red.totalChapters + buckets.yellow.totalChapters + buckets.green.totalChapters;

  return {
    hasEnrolledZoneSubjects: totalMappedChapters > 0,
    totalMappedChapters,
    buckets,
    subjectBreakdown,
  };
}
