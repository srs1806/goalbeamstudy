import React, { useState, useMemo } from 'react';
import { MockPaperAttempt, Profile } from '../../types/tracker';
import { CLASS_10_SUBJECTS } from '../../data/chaptersData';
import { getChapterPriorityZone, PRIORITY_ZONE_META } from '../../data/priorityZones';
import { updateStreak } from '../../utils/storage';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';

interface MistakeAndScoreTrackerProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  onNavigateToChapter?: (subjectId: string, chapterId: string) => void;
  onLaunchMockPaper?: () => void;
}

export const MistakeAndScoreTracker: React.FC<MistakeAndScoreTrackerProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  onNavigateToChapter,
  onLaunchMockPaper,
}) => {
  const enrolledSubjects = useMemo(() => {
    const ids = profile.selectedSubjectIds || ['science', 'maths', 'sst', 'english', 'hindi_b'];
    const filtered = CLASS_10_SUBJECTS.filter((s) => ids.includes(s.id));
    return filtered.length > 0 ? filtered : CLASS_10_SUBJECTS.slice(0, 5);
  }, [profile.selectedSubjectIds]);

  const mockAttempts = profile.mockPaperAttempts || [];

  // Sample Paper /80 logger state
  const [showLogForm, setShowLogForm] = useState(false);
  const [paperTitle, setPaperTitle] = useState('');
  const [paperSubjectId, setPaperSubjectId] = useState(enrolledSubjects[0]?.id || 'science');
  const [paperScore, setPaperScore] = useState('72');
  const [paperMinutes, setPaperMinutes] = useState('165');
  const [paperWeakChapterId, setPaperWeakChapterId] = useState('');
  const [paperMarksLostInWeak, setPaperMarksLostInWeak] = useState('4');

  const logSubjectChapters = useMemo(() => {
    const sub = CLASS_10_SUBJECTS.find((s) => s.id === paperSubjectId);
    return sub?.groups.flatMap((g) => g.chapters) || [];
  }, [paperSubjectId]);

  const latestMock = mockAttempts[0] || null;
  const bestMockScore = useMemo(() => {
    if (mockAttempts.length === 0) return null;
    return Math.max(...mockAttempts.map((a) => a.scoreOutOf80));
  }, [mockAttempts]);

  const averageMockScore = useMemo(() => {
    if (mockAttempts.length === 0) return null;
    const total = mockAttempts.reduce((acc, a) => acc + a.scoreOutOf80, 0);
    return Math.round((total / mockAttempts.length) * 10) / 10;
  }, [mockAttempts]);

  // Weak-Chapter Marks-Lost Analyzer based on /80 Mock Papers
  const weakChapterRanks = useMemo(() => {
    const map = new Map<
      string,
      {
        chapterId: string;
        chapterName: string;
        subjectId: string;
        subjectName: string;
        mockMarksLost: number;
      }
    >();

    for (const att of mockAttempts) {
      for (const ch of att.weakChapters || []) {
        if (ch.marksLost <= 0) continue;
        const key = `${ch.subjectId}::${ch.chapterName.toLowerCase()}`;
        const prev = map.get(key) || {
          chapterId: ch.chapterId,
          chapterName: ch.chapterName,
          subjectId: ch.subjectId,
          subjectName: att.subjectName,
          mockMarksLost: 0,
        };
        prev.mockMarksLost = Math.round((prev.mockMarksLost + ch.marksLost) * 2) / 2;
        map.set(key, prev);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.mockMarksLost - a.mockMarksLost)
      .slice(0, 8);
  }, [mockAttempts]);

  const handleLogSamplePaper = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuestPreview) return;
    const numericScore = Math.min(80, Math.max(0, Number(paperScore) || 0));
    const numericMinutes = Math.min(240, Math.max(15, Number(paperMinutes) || 180));
    const sub = CLASS_10_SUBJECTS.find((s) => s.id === paperSubjectId);
    const weakCh = logSubjectChapters.find((c) => c.id === paperWeakChapterId);
    const lost = Math.min(80, Math.max(0, Number(paperMarksLostInWeak) || 0));

    const entry: MockPaperAttempt = {
      id: `sqp-${Date.now()}`,
      title: paperTitle.trim() || `${sub?.name || 'CBSE'} Official Sample Paper`,
      sourceType: 'external_sqp',
      subjectId: paperSubjectId,
      subjectName: sub?.name || paperSubjectId,
      scoreOutOf80: numericScore,
      totalMaxMarks: 80,
      durationMinutes: numericMinutes,
      weakChapters: weakCh
        ? [
            {
              chapterId: weakCh.id,
              chapterName: weakCh.name,
              subjectId: paperSubjectId,
              marksEarned: Math.max(0, 10 - lost),
              marksPossible: 10,
              marksLost: lost,
            },
          ]
        : [],
      completedAt: new Date().toISOString(),
    };

    onUpdateProfile(
      updateStreak({
        ...profile,
        xp: (profile.xp || 0) + 40,
        mockPaperAttempts: [entry, ...mockAttempts].slice(0, 40),
      })
    );
    setPaperTitle('');
    setShowLogForm(false);
  };

  const deleteMockAttempt = (id: string) => {
    if (isGuestPreview) return;
    onUpdateProfile({
      ...profile,
      mockPaperAttempts: mockAttempts.filter((a) => a.id !== id),
    });
  };

  const targetOutOf80 = Math.round(((profile.targetPercentage || 95) / 100) * 80);

  return (
    <div className="space-y-6">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Papers Logged
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-[var(--text-primary)] mt-1">
            {mockAttempts.length}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Average Score (/80)
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-1">
            {averageMockScore !== null ? `${averageMockScore}/80` : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Latest Paper (/80)
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-cyan-400 mt-1">
            {latestMock ? `${latestMock.scoreOutOf80}/80` : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Target Board Goal
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-[var(--text-primary)] mt-1">
            {bestMockScore !== null ? `${bestMockScore}/${targetOutOf80}` : `${targetOutOf80}/80`}
          </div>
        </div>
      </div>

      {/* Weak-Chapter Analyzer + Sample Paper /80 Score Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Weak-Chapter Marks-Lost Analyzer */}
        <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 sm:p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Chapters Needing Revision</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Chapters ranked by marks lost across 80-mark sample papers
            </p>
          </div>

          {weakChapterRanks.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-5 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Complete an 80-mark mock paper or log a sample paper score to track chapter-wise marks lost.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {weakChapterRanks.map((ch) => {
                const zone = getChapterPriorityZone(ch.chapterId);
                return (
                  <div
                    key={`${ch.subjectId}-${ch.chapterName}`}
                    className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {ch.chapterName}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {ch.subjectName}
                          {zone ? ` · ${PRIORITY_ZONE_META[zone].shortLabel}` : ''}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-black text-rose-400 shrink-0">
                        -{ch.mockMarksLost}M lost
                      </span>
                    </div>

                    {onNavigateToChapter && ch.chapterId && (
                      <button
                        type="button"
                        onClick={() => onNavigateToChapter(ch.subjectId, ch.chapterId)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-blue-500/65 hover:border-blue-400 text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Revise Chapter</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sample Paper & Mock /80 Score Tracker */}
        <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Sample Paper Score Tracker (/80)</span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Log external CBSE SQPs / Pre-Boards or review simulated 80-mark papers
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {onLaunchMockPaper && (
                <button
                  type="button"
                  onClick={onLaunchMockPaper}
                  className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  Run 80M Mock
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowLogForm((p) => !p)}
                className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-cyan-300/70 text-slate-950 font-black text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Log Sample Paper /80</span>
              </button>
            </div>
          </div>

          {showLogForm && (
            <form
              onSubmit={handleLogSamplePaper}
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Sample Paper / Pre-Board Title
                  </label>
                  <input
                    type="text"
                    value={paperTitle}
                    onChange={(e) => setPaperTitle(e.target.value)}
                    placeholder="e.g., CBSE Official SQP Set 1"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Subject
                  </label>
                  <select
                    value={paperSubjectId}
                    onChange={(e) => {
                      setPaperSubjectId(e.target.value);
                      setPaperWeakChapterId('');
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    {enrolledSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Marks Scored (out of 80)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step="0.5"
                    value={paperScore}
                    onChange={(e) => setPaperScore(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-mono tabular-nums text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Time Taken (minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={240}
                    value={paperMinutes}
                    onChange={(e) => setPaperMinutes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-mono tabular-nums text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Weakest Chapter in Paper (Optional)
                  </label>
                  <select
                    value={paperWeakChapterId}
                    onChange={(e) => setPaperWeakChapterId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">None specified</option>
                    {logSubjectChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Ch {c.no}: {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    Marks Lost in Weak Chapter
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step="0.5"
                    value={paperMarksLostInWeak}
                    onChange={(e) => setPaperMarksLostInWeak(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-mono tabular-nums text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Save Paper Score
                </button>
              </div>
            </form>
          )}

          {mockAttempts.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-6 text-center space-y-2">
              <Award className="w-8 h-8 text-cyan-400 mx-auto" />
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Log at least 5 sample papers out of 80 before boards to lock in a 95+ score.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {mockAttempts.map((att) => {
                const pct = Math.round((att.scoreOutOf80 / 80) * 100);
                const hitTarget = att.scoreOutOf80 >= targetOutOf80;
                return (
                  <div
                    key={att.id}
                    className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                          {att.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {att.subjectName} · {att.durationMinutes} min ·{' '}
                          {new Date(att.completedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono tabular-nums text-sm font-black ${
                            hitTarget ? 'text-emerald-400' : 'text-cyan-400'
                          }`}
                        >
                          {att.scoreOutOf80}/80 ({pct}%)
                        </span>
                        {!isGuestPreview && (
                          <button
                            type="button"
                            onClick={() => deleteMockAttempt(att.id)}
                            title="Delete entry"
                            className="p-1.5 rounded-lg border border-rose-500/75 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          hitTarget ? 'bg-emerald-500' : 'bg-cyan-500'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
