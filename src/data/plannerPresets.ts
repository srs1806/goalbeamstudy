import { TimetableSlot } from '../types/tracker';

export function buildSuggestedExamDateSheet(
  selectedSubjectIds: string[],
  firstPaperDateRaw?: string
): Record<string, string> {
  // Parse DD/MM/YYYY or fallback to Feb 15 next academic year
  let baseYear = new Date().getFullYear();
  if (new Date().getMonth() >= 3) {
    baseYear += 1;
  }
  const parsed = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(firstPaperDateRaw || '');
  const startDate = parsed
    ? new Date(Number(parsed[3]), Number(parsed[2]) - 1, Number(parsed[1]))
    : new Date(baseYear, 1, 15);

  const dayOffsetBySubject: Record<string, number> = {
    english: 0,
    english_comm: 0,
    hindi_b: 4,
    hindi_a: 4,
    sanskrit: 4,
    urdu_b: 4,
    science: 8,
    sst: 13,
    maths: 18,
    maths_basic: 18,
    it_402: 22,
    ai_417: 22,
    ca_165: 22,
  };

  const result: Record<string, string> = {};
  let fallbackOffset = 3;

  selectedSubjectIds.forEach((subId) => {
    const offset =
      subId in dayOffsetBySubject
        ? dayOffsetBySubject[subId]
        : (fallbackOffset += 3);
    const examDate = new Date(startDate.getTime() + offset * 24 * 60 * 60 * 1000);
    const yyyy = examDate.getFullYear();
    const mm = String(examDate.getMonth() + 1).padStart(2, '0');
    const dd = String(examDate.getDate()).padStart(2, '0');
    result[subId] = `${yyyy}-${mm}-${dd}`;
  });

  return result;
}

export function buildDefaultTimetableSlots(selectedSubjectIds: string[]): TimetableSlot[] {
  const s1 = selectedSubjectIds[0] || 'maths';
  const s2 = selectedSubjectIds[1] || 'science';
  const s3 = selectedSubjectIds[2] || 'sst';
  return [
    {
      id: 'slot-morning-focus',
      startTime: '05:00',
      endTime: '06:00',
      subjectId: s1,
      taskType: 'study',
      title: 'Sunrise Concept & NCERT Block',
    },
    {
      id: 'slot-afternoon-mcq',
      startTime: '16:30',
      endTime: '17:00',
      subjectId: s2,
      taskType: 'mcq',
      title: 'DIGRAJ SINGH RAJPUT SST Sprint',
    },
    {
      id: 'slot-evening-recall',
      startTime: '20:00',
      endTime: '20:45',
      subjectId: s3,
      taskType: 'revision',
      title: 'PYQ Practice & Concept Revision',
    },
  ];
}
