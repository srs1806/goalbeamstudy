import { MistakeEntry } from '../../types/tracker';

export function mergeMistakesIntoBank(
  existingBank: MistakeEntry[] = [],
  incoming: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>>
): MistakeEntry[] {
  if (incoming.length === 0) return existingBank;
  const nowIso = new Date().toISOString();
  const next = [...existingBank];

  for (const item of incoming) {
    const normalizedQ = item.question.trim().toLowerCase().slice(0, 140);
    const matchIdx = next.findIndex(
      (m) =>
        m.subjectId === item.subjectId &&
        m.question.trim().toLowerCase().slice(0, 140) === normalizedQ
    );

    if (matchIdx >= 0) {
      const prev = next[matchIdx];
      next[matchIdx] = {
        ...prev,
        ...item,
        id: prev.id,
        missCount: (prev.missCount || 1) + 1,
        lastMissedAt: nowIso,
        status: 'active',
      };
    } else {
      next.unshift({
        ...item,
        missCount: 1,
        lastMissedAt: nowIso,
        status: 'active',
      });
    }
  }

  return next.slice(0, 150);
}
