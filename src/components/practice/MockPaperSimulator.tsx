import React, { useState, useEffect, useMemo } from 'react';
import {
  MistakeEntry,
  MockChapterBreakdown,
  MockPaperAttempt,
  MockPaperDraft,
  MockPaperSectionScore,
  MockQuestionItem,
  MockSectionCode,
  Profile,
} from '../../types/tracker';
import { CLASS_10_SUBJECTS } from '../../data/chaptersData';
import {
  evaluateSubjectiveOffline,
  generateOfflineMockPaper,
} from '../../data/boardMasteryBank';
import { updateStreak } from '../../utils/storage';
import { mergeMistakesIntoBank } from './mistakeUtils';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface MockPaperSimulatorProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  onOpenScoreTracker?: () => void;
}

const SECTION_META: Array<{ code: MockSectionCode; label: string; marksInfo: string }> = [
  { code: 'A', label: 'Section A', marksInfo: '20 × 1M (MCQs & A/R)' },
  { code: 'B', label: 'Section B', marksInfo: '5 × 2M (VSA)' },
  { code: 'C', label: 'Section C', marksInfo: '6 × 3M (SA)' },
  { code: 'D', label: 'Section D', marksInfo: '4 × 5M (LA)' },
  { code: 'E', label: 'Section E', marksInfo: '3 × 4M (Case Study)' },
];

export const MockPaperSimulator: React.FC<MockPaperSimulatorProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  onOpenScoreTracker,
}) => {
  const enrolledSubjects = useMemo(() => {
    const ids = profile.selectedSubjectIds || ['science', 'maths', 'sst', 'english', 'hindi_b'];
    const filtered = CLASS_10_SUBJECTS.filter((s) => ids.includes(s.id));
    return filtered.length > 0 ? filtered : CLASS_10_SUBJECTS.slice(0, 5);
  }, [profile.selectedSubjectIds]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    profile.activeMockDraft?.subjectId || enrolledSubjects[0]?.id || 'science'
  );
  const selectedSubject = useMemo(
    () => enrolledSubjects.find((s) => s.id === selectedSubjectId) || enrolledSubjects[0],
    [enrolledSubjects, selectedSubjectId]
  );

  const [draft, setDraft] = useState<MockPaperDraft | null>(profile.activeMockDraft || null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [finalResult, setFinalResult] = useState<MockPaperAttempt | null>(null);
  const [aiGradingAll, setAiGradingAll] = useState(false);

  // Sync draft safely into profile every 10 seconds or when answers change
  useEffect(() => {
    if (!draft || reviewMode || isGuestPreview) return;
    const syncTimer = window.setInterval(() => {
      onUpdateProfile({
        ...profile,
        activeMockDraft: draft,
      });
    }, 10000);
    return () => window.clearInterval(syncTimer);
  }, [draft, reviewMode, isGuestPreview]);

  // 3-Hour (10,800s) Countdown Timer
  useEffect(() => {
    if (!draft || isPaused || reviewMode) return;
    const timer = window.setInterval(() => {
      setDraft((prev) => {
        if (!prev) return null;
        if (prev.secondsRemaining <= 1) {
          return { ...prev, secondsRemaining: 0 };
        }
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [Boolean(draft), isPaused, reviewMode]);

  useEffect(() => {
    if (draft && !reviewMode && draft.secondsRemaining === 0) {
      enterSubjectiveScoringPhase();
    }
  }, [draft?.secondsRemaining, reviewMode]);

  const startNewMockPaper = () => {
    const sub = selectedSubject || enrolledSubjects[0];
    const chapters = sub?.groups.flatMap((g) => g.chapters) || [];
    const questions = generateOfflineMockPaper({
      subjectId: sub.id,
      subjectName: sub.name,
      chapters,
      seedToken: String(Date.now()),
    });

    const newDraft: MockPaperDraft = {
      id: `mock-${Date.now()}`,
      subjectId: sub.id,
      subjectName: sub.name,
      title: `${sub.name} Full Board Mock Paper (80 Marks)`,
      startedAt: new Date().toISOString(),
      secondsRemaining: 10800, // 3 Hours
      questions,
      objectiveAnswers: {},
      subjectiveAnswers: {},
      checkedRubrics: {},
      flaggedIds: [],
    };
    setDraft(newDraft);
    setCurrentQIdx(0);
    setIsPaused(false);
    setReviewMode(false);
    setFinalResult(null);
    if (!isGuestPreview) {
      onUpdateProfile({ ...profile, activeMockDraft: newDraft });
    }
  };

  const enterSubjectiveScoringPhase = async () => {
    if (!draft) return;
    setIsPaused(true);
    setReviewMode(true);

    // Pre-populate subjective CBSE keyword checklists using offline keyword matcher
    const preChecked: Record<string, string[]> = { ...draft.checkedRubrics };
    for (const q of draft.questions) {
      if (q.kind === 'subjective' && q.markingKeywords && !preChecked[q.id]) {
        const ans = draft.subjectiveAnswers[q.id] || '';
        if (ans.trim()) {
          const offlineEval = evaluateSubjectiveOffline(ans, q.markingKeywords, q.marks);
          preChecked[q.id] = offlineEval.matchedKeywords;
        } else {
          preChecked[q.id] = [];
        }
      }
    }
    setDraft({ ...draft, checkedRubrics: preChecked });
  };

  const handleAiCheckWrittenAnswers = async () => {
    if (!draft) return;
    setAiGradingAll(true);
    const updatedRubrics = { ...draft.checkedRubrics };

    for (const q of draft.questions) {
      if (q.kind !== 'subjective' || !q.markingKeywords) continue;
      const ans = (draft.subjectiveAnswers[q.id] || '').trim();
      if (!ans) {
        updatedRubrics[q.id] = [];
        continue;
      }
      try {
        const response = await fetch('/api/board/evaluate-answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subjectName: draft.subjectName,
            chapterName: q.chapterName,
            question: q.question,
            studentAnswer: ans,
            maxMarks: q.marks,
            markingKeywords: q.markingKeywords,
            modelAnswer: q.modelAnswer,
          }),
        });
        const data = await response.json();
        if (response.ok && data?.success && Array.isArray(data.evaluation?.matchedKeywords)) {
          updatedRubrics[q.id] = data.evaluation.matchedKeywords;
        } else {
          const fallback = evaluateSubjectiveOffline(ans, q.markingKeywords, q.marks);
          updatedRubrics[q.id] = fallback.matchedKeywords;
        }
      } catch {
        const fallback = evaluateSubjectiveOffline(ans, q.markingKeywords, q.marks);
        updatedRubrics[q.id] = fallback.matchedKeywords;
      }
    }

    setDraft({ ...draft, checkedRubrics: updatedRubrics });
    setAiGradingAll(false);
  };

  const getQuestionScoredMarks = (q: MockQuestionItem, currentDraft: MockPaperDraft): number => {
    if (q.kind === 'mcq' || q.kind === 'assertion_reason') {
      return currentDraft.objectiveAnswers[q.id] === q.correctIndex ? 1 : 0;
    }
    if (q.kind === 'case_study' && q.subQuestions) {
      return q.subQuestions.reduce(
        (sum, sq) =>
          currentDraft.objectiveAnswers[sq.id] === sq.correctIndex ? sum + sq.marks : sum,
        0
      );
    }
    if (q.kind === 'subjective') {
      const kws = q.markingKeywords || [];
      const checked = currentDraft.checkedRubrics[q.id] || [];
      if (kws.length === 0) return 0;
      const ratio = checked.length / kws.length;
      return Math.min(q.marks, Math.round(ratio * q.marks * 2) / 2);
    }
    return 0;
  };

  const handleFinalizeAndSaveMock = () => {
    if (!draft) return;

    const sectionScores: MockPaperSectionScore[] = SECTION_META.map((sec) => {
      const secQs = draft.questions.filter((q) => q.section === sec.code);
      const maxMarks = secQs.reduce((s, q) => s + q.marks, 0);
      const scored = secQs.reduce((s, q) => s + getQuestionScoredMarks(q, draft), 0);
      return { section: sec.code, label: sec.label, scored, maxMarks };
    });

    const totalScoreOutOf80 = Math.round(
      sectionScores.reduce((s, sec) => s + sec.scored, 0) * 2
    ) / 2;

    // Chapter-wise marks lost breakdown
    const chapterMap = new Map<string, MockChapterBreakdown>();
    const missedEntries: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>> = [];

    for (const q of draft.questions) {
      const scored = getQuestionScoredMarks(q, draft);
      const existing = chapterMap.get(q.chapterId) || {
        chapterId: q.chapterId,
        chapterName: q.chapterName,
        subjectId: q.subjectId,
        marksEarned: 0,
        marksPossible: 0,
        marksLost: 0,
      };
      existing.marksEarned += scored;
      existing.marksPossible += q.marks;
      existing.marksLost = Math.max(0, Math.round((existing.marksPossible - existing.marksEarned) * 2) / 2);
      chapterMap.set(q.chapterId, existing);

      // Auto-capture wrong objective or low-scoring (<70%) subjective items
      if ((q.kind === 'mcq' || q.kind === 'assertion_reason') && scored < 1 && q.options) {
        missedEntries.push({
          id: `mistake-mock-${q.id}-${Date.now()}`,
          source: 'mock',
          subjectId: q.subjectId,
          subjectName: draft.subjectName,
          chapterId: q.chapterId,
          chapterName: q.chapterName,
          topicTag: q.topicTag,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          userSelectedIndex: draft.objectiveAnswers[q.id],
          expectedAnswer: `${q.options[q.correctIndex ?? 0]} — ${q.modelAnswer}`,
        });
      } else if (q.kind === 'subjective' && scored / q.marks < 0.7) {
        missedEntries.push({
          id: `mistake-mock-sub-${q.id}-${Date.now()}`,
          source: 'mock',
          subjectId: q.subjectId,
          subjectName: draft.subjectName,
          chapterId: q.chapterId,
          chapterName: q.chapterName,
          topicTag: `${q.marks}M Mock Q${q.qNumber} · ${q.topicTag}`,
          question: q.question,
          userAnswerText: draft.subjectiveAnswers[q.id] || '',
          expectedAnswer: q.modelAnswer,
          keywords: q.markingKeywords,
        });
      } else if (q.kind === 'case_study' && q.subQuestions) {
        for (const sq of q.subQuestions) {
          if (draft.objectiveAnswers[sq.id] !== sq.correctIndex) {
            missedEntries.push({
              id: `mistake-mock-cs-${sq.id}-${Date.now()}`,
              source: 'mock',
              subjectId: q.subjectId,
              subjectName: draft.subjectName,
              chapterId: q.chapterId,
              chapterName: q.chapterName,
              topicTag: q.topicTag,
              question: `[${q.question}] ${sq.question}`,
              options: sq.options,
              correctIndex: sq.correctIndex,
              userSelectedIndex: draft.objectiveAnswers[sq.id],
              expectedAnswer: `${sq.options[sq.correctIndex]} — ${sq.explanation}`,
            });
          }
        }
      }
    }

    const durationMinutes = Math.max(
      1,
      Math.round((10800 - draft.secondsRemaining) / 60)
    );

    const attempt: MockPaperAttempt = {
      id: `mock-attempt-${Date.now()}`,
      title: draft.title,
      sourceType: 'simulated',
      subjectId: draft.subjectId,
      subjectName: draft.subjectName,
      scoreOutOf80: totalScoreOutOf80,
      totalMaxMarks: 80,
      durationMinutes,
      sectionScores,
      weakChapters: Array.from(chapterMap.values()).sort((a, b) => b.marksLost - a.marksLost),
      completedAt: new Date().toISOString(),
    };

    if (totalScoreOutOf80 >= 68) {
      try {
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      } catch {}
    }

    if (!isGuestPreview) {
      const nextMistakes = mergeMistakesIntoBank(profile.mistakeBank, missedEntries);
      const nextMocks = [attempt, ...(profile.mockPaperAttempts || [])].slice(0, 40);
      onUpdateProfile(
        updateStreak({
          ...profile,
          xp: (profile.xp || 0) + 120,
          focusPoints: (profile.focusPoints || 0) + 120,
          mockPaperAttempts: nextMocks,
          mistakeBank: nextMistakes,
          activeMockDraft: null,
        })
      );
    }

    setFinalResult(attempt);
    setDraft(null);
    setReviewMode(false);
  };

  const formatHMS = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(
      2,
      '0'
    )}`;
  };

  const isQuestionAnswered = (q: MockQuestionItem, d: MockPaperDraft) => {
    if (q.kind === 'mcq' || q.kind === 'assertion_reason') {
      return d.objectiveAnswers[q.id] !== undefined;
    }
    if (q.kind === 'case_study' && q.subQuestions) {
      return q.subQuestions.some((sq) => d.objectiveAnswers[sq.id] !== undefined);
    }
    return Boolean((d.subjectiveAnswers[q.id] || '').trim());
  };

  // =========================================================================
  // VIEW 1: FINAL SAVED MOCK REPORT
  // =========================================================================
  if (finalResult) {
    const pct = Math.round((finalResult.scoreOutOf80 / 80) * 100);
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-color)]">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {finalResult.subjectName} · 3-Hour Board Mock Complete · {finalResult.durationMinutes} min used
            </p>
            <h2 className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[var(--text-primary)] mt-1">
              {finalResult.scoreOutOf80} / 80 ({pct}%)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenScoreTracker && (
              <button
                type="button"
                onClick={onOpenScoreTracker}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-blue-500/70 text-slate-950 font-black text-xs cursor-pointer"
              >
                Open /80 Score Tracker &amp; Weak Chapters →
              </button>
            )}
            <button
              type="button"
              onClick={() => setFinalResult(null)}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              Take Another Mock
            </button>
          </div>
        </div>

        {finalResult.sectionScores && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {finalResult.sectionScores.map((sec) => (
              <div
                key={sec.section}
                className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3 text-center"
              >
                <div className="text-xs font-bold text-[var(--text-secondary)]">{sec.label}</div>
                <div className="text-lg font-black font-mono tabular-nums text-cyan-400 mt-1">
                  {sec.scored}/{sec.maxMarks}
                </div>
              </div>
            ))}
          </div>
        )}

        {finalResult.weakChapters && finalResult.weakChapters.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              Chapters Losing Marks (Fix These First for 95+)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {finalResult.weakChapters.slice(0, 6).map((ch) => (
                <div
                  key={ch.chapterId}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs"
                >
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {ch.chapterName}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-rose-400 shrink-0">
                    -{ch.marksLost} marks lost ({ch.marksEarned}/{ch.marksPossible})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: START SCREEN (OR RESUME IN-PROGRESS DRAFT)
  // =========================================================================
  if (!draft) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 shadow-sm space-y-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            Authentic CBSE Class 10 Blueprint · 38 Questions · 3 Hours (180 Minutes)
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
            Full 80-Mark Board Exam Simulator (Sections A–E)
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Simulate complete board-exam stamina with timed Section A (20×1M), Section B (5×2M), Section C (6×3M), Section D (4×5M), and Section E (3×4M Case Studies). Auto-saves drafts on slow connections and scores Sections B–D with CBSE keyword checklists.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {SECTION_META.map((sec) => (
            <div
              key={sec.code}
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3"
            >
              <div className="text-xs font-black text-[var(--text-primary)]">{sec.label}</div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] mt-0.5">
                {sec.marksInfo}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2">
          <div className="sm:w-72 min-w-0">
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              Choose Subject for 80-Mark Paper
            </label>
            <select
              value={selectedSubject?.id || ''}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 text-sm font-semibold text-[var(--text-primary)]"
            >
              {enrolledSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={startNewMockPaper}
            className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-blue-500/70 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal text-center max-w-full"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>Start 3-Hour 80-Mark Mock Paper</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: SUBJECTIVE SECTION REVIEW & FINAL /80 COMPUTATION
  // =========================================================================
  if (reviewMode) {
    const subjectiveQs = draft.questions.filter((q) => q.kind === 'subjective');
    const totalProjected = draft.questions.reduce(
      (sum, q) => sum + getQuestionScoredMarks(q, draft),
      0
    );

    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Step 2 of Submission · Verify Section B, C &amp; D Marking Checklists
            </p>
            <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
              Mock Paper Evaluation — Current Total:{' '}
              <span className="font-mono tabular-nums text-cyan-400">
                {Math.round(totalProjected * 2) / 2}/80
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aiGradingAll}
              onClick={handleAiCheckWrittenAnswers}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-cyan-500/40 text-xs font-bold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {aiGradingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>AI Check All Written Answers</span>
            </button>
            <button
              type="button"
              onClick={handleFinalizeAndSaveMock}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              Save Final /80 Result
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {subjectiveQs.map((q) => {
            const kws = q.markingKeywords || [];
            const checked = draft.checkedRubrics[q.id] || [];
            const marksScored = getQuestionScoredMarks(q, draft);
            return (
              <div
                key={q.id}
                className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--text-secondary)]">
                    Q{q.qNumber} · Section {q.section} · {q.chapterName}
                  </span>
                  <span className="font-mono tabular-nums font-black text-cyan-400">
                    {marksScored}/{q.marks} Marks
                  </span>
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{q.question}</p>
                <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-card)] rounded-lg p-3 border border-[var(--border-color)]">
                  <span className="font-bold text-[var(--text-primary)]">Your answer: </span>
                  {draft.subjectiveAnswers[q.id]?.trim() || 'Not written'}
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                    Tick CBSE Value Points Covered:
                  </div>
                  {kws.map((kw, idx) => {
                    const isChecked = checked.includes(kw);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          const next = isChecked
                            ? checked.filter((c) => c !== kw)
                            : [...checked, kw];
                          setDraft({
                            ...draft,
                            checkedRubrics: { ...draft.checkedRubrics, [q.id]: next },
                          });
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-[var(--text-primary)]'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                              : 'border-[var(--border-color)]'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>{kw}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: ACTIVE 3-HOUR EXAM WORKSPACE
  // =========================================================================
  const activeQ = draft.questions[currentQIdx] || draft.questions[0];
  const isFlagged = draft.flaggedIds.includes(activeQ.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 38-Question Palette & Timer */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {draft.subjectName} · 80 Marks
              </p>
              <div className="text-2xl font-black font-mono tabular-nums text-cyan-400 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-5 h-5 shrink-0" />
                <span>{formatHMS(draft.secondsRemaining)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>

          {/* Section Jump Tabs */}
          <div className="grid grid-cols-5 gap-1">
            {SECTION_META.map((sec) => {
              const firstIdx = draft.questions.findIndex((q) => q.section === sec.code);
              const isCurrentSec = activeQ.section === sec.code;
              return (
                <button
                  key={sec.code}
                  type="button"
                  onClick={() => firstIdx >= 0 && setCurrentQIdx(firstIdx)}
                  className={`px-1 py-1.5 rounded-lg font-mono text-[10px] sm:text-xs font-extrabold border cursor-pointer ${
                    isCurrentSec
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-blue-500/45 hover:border-blue-400'
                  }`}
                >
                  Sec {sec.code}
                </button>
              );
            })}
          </div>

          {/* Question Palette */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-secondary)]">
              Question Palette (38 Questions)
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-8 gap-1.5">
              {draft.questions.map((q, idx) => {
                const answered = isQuestionAnswered(q, draft);
                const flagged = draft.flaggedIds.includes(q.id);
                const active = idx === currentQIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQIdx(idx)}
                    className={`h-8 rounded-lg font-mono tabular-nums text-xs font-bold border cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : flagged
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                        : answered
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                    }`}
                  >
                    {q.qNumber}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={enterSubjectiveScoringPhase}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
            >
              Submit Paper &amp; Score /80
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                if (!isGuestPreview) {
                  onUpdateProfile({ ...profile, activeMockDraft: null });
                }
              }}
              className="w-full py-2 rounded-xl bg-[var(--bg-elevated)] border border-rose-500/80 hover:border-rose-400 text-xs font-bold text-rose-400 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Discard Current Paper</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Active Question Stage */}
      <div className="lg:col-span-8 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-color)]">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Section {activeQ.section} · {activeQ.chapterName} · {activeQ.marks}{' '}
              {activeQ.marks === 1 ? 'Mark' : 'Marks'}
            </div>
            <h3 className="text-base font-black font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
              Question {activeQ.qNumber} of {draft.questions.length}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextFlags = isFlagged
                ? draft.flaggedIds.filter((id) => id !== activeQ.id)
                : [...draft.flaggedIds, activeQ.id];
              setDraft({ ...draft, flaggedIds: nextFlags });
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              isFlagged
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            <span>{isFlagged ? 'Marked for Review' : 'Mark for Review'}</span>
          </button>
        </div>

        {(activeQ.kind === 'mcq' || activeQ.kind === 'assertion_reason') && activeQ.options && (
          <div className="space-y-4">
            <p className="text-base sm:text-lg font-bold text-[var(--text-primary)] whitespace-pre-line leading-relaxed">
              {activeQ.question}
            </p>
            <div className="space-y-2">
              {activeQ.options.map((opt, idx) => {
                const picked = draft.objectiveAnswers[activeQ.id] === idx;
                return (
                  <button
                    key={`${activeQ.id}-${idx}`}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        objectiveAnswers: { ...draft.objectiveAnswers, [activeQ.id]: idx },
                      })
                    }
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-start gap-3 cursor-pointer ${
                      picked
                        ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-cyan-400/50'
                    }`}
                  >
                    <span className="font-mono font-black text-cyan-400 shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeQ.kind === 'subjective' && (
          <div className="space-y-3">
            <p className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-relaxed">
              {activeQ.question}
            </p>
            <textarea
              value={draft.subjectiveAnswers[activeQ.id] || ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  subjectiveAnswers: { ...draft.subjectiveAnswers, [activeQ.id]: e.target.value },
                })
              }
              rows={7}
              placeholder={`Write your ${activeQ.marks}-mark answer with clear steps and NCERT keywords...`}
              className="w-full px-3.5 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:outline-none focus:border-cyan-400 text-sm text-[var(--text-primary)]"
            />
          </div>
        )}

        {activeQ.kind === 'case_study' && activeQ.subQuestions && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-cyan-400">{activeQ.question}</div>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                {activeQ.passage}
              </p>
            </div>
            {activeQ.subQuestions.map((sq, idx) => (
              <div key={sq.id} className="space-y-2">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  ({idx + 1}) {sq.question}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {sq.options.map((opt, oIdx) => {
                    const picked = draft.objectiveAnswers[sq.id] === oIdx;
                    return (
                      <button
                        key={`${sq.id}-${oIdx}`}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            objectiveAnswers: { ...draft.objectiveAnswers, [sq.id]: oIdx },
                          })
                        }
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs sm:text-sm cursor-pointer ${
                          picked
                            ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)]'
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]">
          <button
            type="button"
            disabled={currentQIdx === 0}
            onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
            className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            Previous Question
          </button>

          {currentQIdx < draft.questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentQIdx((i) => i + 1)}
              className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-cyan-300/70 text-slate-950 font-black text-xs cursor-pointer"
            >
              Save &amp; Next
            </button>
          ) : (
            <button
              type="button"
              onClick={enterSubjectiveScoringPhase}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 font-black text-xs cursor-pointer"
            >
              Finish &amp; Review /80
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
