import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import { getChapterPriorityZone, getPriorityZoneWeight } from '../data/priorityZones';
import { getStagesForSubject } from '../data/stagesCatalog';
import {
  LanguageMode,
  PriorityZone,
  Profile,
  StageDefinition,
  SubjectPaceCalculation,
  StageKey,
} from '../types/tracker';
import {
  getLocalizedSubjectName,
  getLocalizedGroupName,
  getLocalizedChapterName,
  getLocalizedChapterPrefix,
} from './chapterTranslations';
import { getSubjectColorTheme } from './subjectColors';

export function parseDDMMYYYY(str: string): Date | null {
  if (!str) return null;
  const parts = str.trim().split(/[/.-]/);
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
  const date = new Date(year, month, day, 23, 59, 59);
  return isNaN(date.getTime()) ? null : date;
}

export function formatToDDMMYYYY(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function isoToDDMMYYYY(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function ddmmyyyyToIso(ddmmyyyy: string): string {
  if (!ddmmyyyy) return '';
  const parts = ddmmyyyy.trim().split(/[/.-]/);
  if (parts.length !== 3) return '';
  const day = parts[0].padStart(2, '0');
  const month = parts[1].padStart(2, '0');
  const year = parts[2];
  return `${year}-${month}-${day}`;
}

/**
 * Calculates days remaining until the target first paper date INCLUSIVELY:
 * includes both the current active study day (starting at 5:00 AM) and the target exam date.
 * Example: From 1st to 15th = 15 days remaining; on the exam date itself = 1 day remaining.
 */
export function getDaysUntilFirstPaper(firstPaperDateStr: string, customNow?: Date): number {
  if (!firstPaperDateStr) return 0;
  const parts = firstPaperDateStr.trim().split(/[/.-]/);
  if (parts.length !== 3) return 0;
  const isIsoOrder = parts[0].length === 4;
  const targetDay = parseInt(isIsoOrder ? parts[2] : parts[0], 10);
  const targetMonth = parseInt(parts[1], 10) - 1;
  const targetYear = parseInt(isIsoOrder ? parts[0] : parts[2], 10);
  if (isNaN(targetDay) || isNaN(targetMonth) || isNaN(targetYear)) return 0;

  const now = customNow || new Date();

  // Current active 5:00 AM study calendar day:
  // Before 5:00 AM still belongs to yesterday's study cycle.
  const activeDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < 5) {
    activeDay.setDate(activeDay.getDate() - 1);
  }

  const activeUTC = Date.UTC(activeDay.getFullYear(), activeDay.getMonth(), activeDay.getDate());
  const targetUTC = Date.UTC(targetYear, targetMonth, targetDay);

  if (targetUTC < activeUTC) {
    return 0;
  }

  const diffDays = Math.round((targetUTC - activeUTC) / (1000 * 60 * 60 * 24));
  // Inclusive of both start day and target day
  return diffDays + 1;
}

/**
 * Calculates milliseconds until the next 5:00 AM rollover
 */
export function getMsUntilNext5am(): number {
  const now = new Date();
  const next5am = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 5, 0, 0, 0);
  if (now.getTime() >= next5am.getTime()) {
    next5am.setDate(next5am.getDate() + 1);
  }
  return next5am.getTime() - now.getTime();
}


export function getSubjectPaceCalculations(profile: Profile): SubjectPaceCalculation[] {
  const daysRemaining = getDaysUntilFirstPaper(profile.firstPaperDate);

  const enrolledSubjectIds = Array.isArray(profile.selectedSubjectIds)
    ? profile.selectedSubjectIds
    : CLASS_10_SUBJECTS.map((s) => s.id);

  return CLASS_10_SUBJECTS
    .filter((subject) => enrolledSubjectIds.includes(subject.id))
    .map((subject) => {
    const activeStages = getStagesForSubject(profile, subject.id);
    const totalStagesPerChapter = activeStages.length;
    const includedChapterIds = profile.examSyllabus[subject.id] || [];
    const subjectProgress = profile.progress[subject.id] || {};

    let totalChaptersInSyllabus = 0;
    let completedChapters = 0;
    let inProgressChapters = 0;
    let completedStages = 0;

    subject.groups.forEach((group) => {
      group.chapters.forEach((chapter) => {
        if (includedChapterIds.includes(chapter.id)) {
          totalChaptersInSyllabus++;
          const chProg = subjectProgress[chapter.id];
          if (chProg) {
            let chDoneCount = 0;
            let chHasStarted = false;

            activeStages.forEach((stage) => {
              const status = chProg.stages[stage.key];
              if (status === 'done') {
                chDoneCount++;
                completedStages++;
              } else if (status === 'in_progress') {
                chHasStarted = true;
              }
            });

            if (chDoneCount === totalStagesPerChapter || chProg.completed) {
              completedChapters++;
            } else if (chDoneCount > 0 || chHasStarted) {
              inProgressChapters++;
            }
          }
        }
      });
    });

    const totalStages = totalChaptersInSyllabus * totalStagesPerChapter;
    const stagesRemaining = Math.max(0, totalStages - completedStages);
    const percentComplete = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
    const stagesPerDayNeeded = daysRemaining > 0 
      ? Number((stagesRemaining / daysRemaining).toFixed(2)) 
      : stagesRemaining;

    let status: SubjectPaceCalculation['status'] = 'on-track';
    if (percentComplete === 100) {
      status = 'completed';
    } else if (stagesPerDayNeeded > 3) {
      status = 'urgent';
    } else if (stagesPerDayNeeded > 1.5) {
      status = 'needs-attention';
    }

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      totalChaptersInSyllabus,
      completedChapters,
      inProgressChapters,
      totalStages,
      completedStages,
      percentComplete,
      stagesRemaining,
      daysRemaining,
      stagesPerDayNeeded,
      status,
    };
  });
}

export function getOverallStats(profile: Profile) {
  const paces = getSubjectPaceCalculations(profile);
  const totalStages = paces.reduce((sum, p) => sum + p.totalStages, 0);
  const completedStages = paces.reduce((sum, p) => sum + p.completedStages, 0);
  const stagesRemaining = paces.reduce((sum, p) => sum + p.stagesRemaining, 0);
  const totalChapters = paces.reduce((sum, p) => sum + p.totalChaptersInSyllabus, 0);
  const completedChapters = paces.reduce((sum, p) => sum + p.completedChapters, 0);
  const overallPercent = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
  const daysRemaining = getDaysUntilFirstPaper(profile.firstPaperDate);
  const dailyTotalStageGoal = daysRemaining > 0 
    ? Number((stagesRemaining / daysRemaining).toFixed(1)) 
    : stagesRemaining;

  return {
    paces,
    totalStages,
    completedStages,
    stagesRemaining,
    totalChapters,
    completedChapters,
    overallPercent,
    daysRemaining,
    dailyTotalStageGoal,
  };
}

export interface FocusTargetItem {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  groupId: string;
  groupName: string;
  chapterId: string;
  chapterNo: number;
  chapterName: string;
  nextStage: StageKey;
  stageLabel: string;
  highYield?: boolean;
  priorityZone?: PriorityZone;
  pyqCount?: number;
  cbqCount?: number;
  completedStagesCount: number;
  totalStagesCount: number;
}

export interface StagePriorityPhaseInfo {
  stage: StageDefinition | null;
  phaseNumber: number;
  totalPhases: number;
  completedChapters: number;
  totalChapters: number;
}

export function getCurrentStagePriorityPhase(profile: Profile): StagePriorityPhaseInfo {
  const enrolledSubjectIds = Array.isArray(profile.selectedSubjectIds)
    ? profile.selectedSubjectIds
    : CLASS_10_SUBJECTS.map((s) => s.id);

  const orderedStagesMap = new Map<string, StageDefinition>();
  const subjectStageKeySets = new Map<string, Set<string>>();
  const chaptersToCheck: Array<{ subjectId: string; chapterId: string }> = [];

  for (const subject of CLASS_10_SUBJECTS) {
    if (!enrolledSubjectIds.includes(subject.id)) continue;
    const subStages = getStagesForSubject(profile, subject.id);
    const keySet = new Set<string>();
    for (const st of subStages) {
      keySet.add(st.key);
      if (!orderedStagesMap.has(st.key)) {
        orderedStagesMap.set(st.key, st);
      }
    }
    subjectStageKeySets.set(subject.id, keySet);

    const includedChapters = profile.examSyllabus[subject.id] || [];
    for (const group of subject.groups) {
      for (const chapter of group.chapters) {
        if (!includedChapters.includes(chapter.id)) continue;
        chaptersToCheck.push({ subjectId: subject.id, chapterId: chapter.id });
      }
    }
  }

  const prioritizedStages = Array.from(orderedStagesMap.values());
  const totalChaptersAll = chaptersToCheck.length;

  for (let i = 0; i < prioritizedStages.length; i++) {
    const stage = prioritizedStages[i];
    let applicableTotal = 0;
    let doneCount = 0;
    for (const item of chaptersToCheck) {
      if (!subjectStageKeySets.get(item.subjectId)?.has(stage.key)) continue;
      applicableTotal++;
      const status = profile.progress?.[item.subjectId]?.[item.chapterId]?.stages?.[stage.key];
      if (status === 'done') {
        doneCount++;
      }
    }
    if (applicableTotal > 0 && doneCount < applicableTotal) {
      return {
        stage,
        phaseNumber: i + 1,
        totalPhases: prioritizedStages.length,
        completedChapters: doneCount,
        totalChapters: applicableTotal,
      };
    }
  }

  return {
    stage: null,
    phaseNumber: prioritizedStages.length,
    totalPhases: prioritizedStages.length,
    completedChapters: totalChaptersAll,
    totalChapters: totalChaptersAll,
  };
}

export function getTodaysFocus(profile: Profile, limit?: number): FocusTargetItem[] {
  const enrolledSubjectIds = Array.isArray(profile.selectedSubjectIds)
    ? profile.selectedSubjectIds
    : CLASS_10_SUBJECTS.map((s) => s.id);

  const perSubjectTargets: FocusTargetItem[] = [];

  // Per-Subject Stage-Wise Priority:
  // Every enrolled subject gets 1 compulsory daily target using THAT subject's own custom stage list.
  // Within each subject independently:
  // 1. Pick the first priority stage (NCERT first, then that subject's ordered stages)
  //    that still has at least one incomplete chapter in THAT subject.
  for (const subject of CLASS_10_SUBJECTS) {
    if (!enrolledSubjectIds.includes(subject.id)) continue;
    const subjectStages = getStagesForSubject(profile, subject.id);
    const includedChapters = profile.examSyllabus[subject.id] || [];
    const subProg = profile.progress[subject.id] || {};

    let chosenItem: FocusTargetItem | null = null;

    for (const targetStage of subjectStages) {
      const subjectCandidates: Array<{ item: FocusTargetItem; inProgress: boolean }> = [];

      for (const group of subject.groups) {
        for (const chapter of group.chapters) {
          if (!includedChapters.includes(chapter.id)) continue;
          const prog = subProg[chapter.id];
          const targetStatus = prog?.stages?.[targetStage.key] || 'none';
          if (targetStatus === 'done') continue;

          let completedStagesCount = 0;
          for (const st of subjectStages) {
            if (prog?.stages?.[st.key] === 'done') {
              completedStagesCount++;
            }
          }

          subjectCandidates.push({
            inProgress: targetStatus === 'in_progress',
            item: {
              subjectId: subject.id,
              subjectName: subject.name,
              subjectCode: subject.code,
              groupId: group.id,
              groupName: group.name || subject.description || 'Core Syllabus Section',
              chapterId: chapter.id,
              chapterNo: chapter.no,
              chapterName: chapter.name,
              nextStage: targetStage.key,
              stageLabel: targetStage.label,
              highYield: chapter.highYield,
              priorityZone: chapter.priorityZone || getChapterPriorityZone(chapter.id),
              pyqCount: chapter.pyqCount,
              cbqCount: chapter.cbqCount,
              completedStagesCount,
              totalStagesCount: subjectStages.length,
            },
          });
        }
      }

      if (subjectCandidates.length > 0) {
        // Within this subject & stage, prefer in-progress chapters, then Red -> Yellow -> Green zone, then High-Yield
        subjectCandidates.sort((a, b) => {
          const aProg = a.inProgress ? 1 : 0;
          const bProg = b.inProgress ? 1 : 0;
          if (bProg !== aProg) return bProg - aProg;
          const aZoneW = getPriorityZoneWeight(a.item.priorityZone);
          const bZoneW = getPriorityZoneWeight(b.item.priorityZone);
          if (bZoneW !== aZoneW) return bZoneW - aZoneW;
          const aHy = a.item.highYield ? 1 : 0;
          const bHy = b.item.highYield ? 1 : 0;
          if (bHy !== aHy) return bHy - aHy;
          return a.item.chapterNo - b.item.chapterNo;
        });

        chosenItem = subjectCandidates[0].item;
        break;
      }
    }

    if (chosenItem) {
      perSubjectTargets.push(chosenItem);
    }
  }

  return typeof limit === 'number' ? perSubjectTargets.slice(0, limit) : perSubjectTargets;
}

export interface SectionTargetCard {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sectionName: string;
  chapterId: string;
  chapterNo: number;
  chapterPrefix: string;
  chapterName: string;
  nextStageKey: StageKey;
  nextStageLabel: string;
  completedStagesCount: number;
  totalStagesCount: number;
  highYield: boolean;
  priorityZone?: PriorityZone;
  subjectPercentComplete: number;
  stagesPerDayNeeded: number;
  colorName: string;
  colorEmoji: string;
  hexPrimary: string;
  hexSecondary: string;
  gradientClass: string;
  borderClass: string;
  badgeBgClass: string;
  textAccentClass: string;
}

export function buildSectionTargetCards(
  profile: Profile,
  language: LanguageMode = 'en'
): SectionTargetCard[] {
  const stats = getOverallStats(profile);
  const focusItems = getTodaysFocus(profile);
  const chPrefix = getLocalizedChapterPrefix(language);

  return focusItems.map((item) => {
    const colorTheme = getSubjectColorTheme(item.subjectId);
    const subjectPace = stats.paces.find((p) => p.subjectId === item.subjectId);
    return {
      ...colorTheme,
      subjectId: item.subjectId,
      subjectCode: item.subjectCode,
      subjectName: getLocalizedSubjectName(item.subjectId, item.subjectName, language),
      sectionName: getLocalizedGroupName(item.groupName, language) || 'Core Syllabus Section',
      chapterId: item.chapterId,
      chapterNo: item.chapterNo,
      chapterPrefix: chPrefix,
      chapterName: getLocalizedChapterName(item.chapterId, item.chapterName, language),
      nextStageKey: item.nextStage,
      nextStageLabel: item.stageLabel,
      completedStagesCount: item.completedStagesCount,
      totalStagesCount: item.totalStagesCount,
      highYield: Boolean(item.highYield),
      priorityZone: item.priorityZone,
      subjectPercentComplete: subjectPace?.percentComplete || 0,
      stagesPerDayNeeded: subjectPace?.stagesPerDayNeeded || 0.5,
      hexPrimary: colorTheme.color,
      hexSecondary: colorTheme.secondaryHex,
    };
  });
}
