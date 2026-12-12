import React, { useState, useMemo, useEffect } from 'react';
import {
  AssertionReasonItem,
  CaseStudyPassage,
  MistakeEntry,
  Profile,
  SubjectiveAiEvaluation,
  SubjectiveAttempt,
  SubjectiveQuestionItem,
} from '../../types/tracker';
import { CLASS_10_SUBJECTS } from '../../data/chaptersData';
import { getChapterPriorityZone, PRIORITY_ZONE_META } from '../../data/priorityZones';
import {
  ASSERTION_REASON_BANK,
  CASE_STUDY_BANK,
  evaluateSubjectiveOffline,
  SUBJECTIVE_BANK,
} from '../../data/boardMasteryBank';
import { updateStreak } from '../../utils/storage';
import { mergeMistakesIntoBank } from './mistakeUtils';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  PenTool,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface CompetencySubjectiveStudioProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  onOpenMistakeTracker?: () => void;
}

type StudioSubMode = 'assertion_reason' | 'case_study' | 'subjective';

export const CompetencySubjectiveStudio: React.FC<CompetencySubjectiveStudioProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  onOpenMistakeTracker,
}) => {
  const enrolledSubjects = useMemo(() => {
    const ids = profile.selectedSubjectIds || ['science', 'maths', 'sst', 'english', 'hindi_b'];
    const filtered = CLASS_10_SUBJECTS.filter((s) => ids.includes(s.id));
    return filtered.length > 0 ? filtered : CLASS_10_SUBJECTS.slice(0, 5);
  }, [profile.selectedSubjectIds]);

  const [subMode, setSubMode] = useState<StudioSubMode>('assertion_reason');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(enrolledSubjects[0]?.id || 'science');
  const selectedSubject = useMemo(
    () => enrolledSubjects.find((s) => s.id === selectedSubjectId) || enrolledSubjects[0],
    [enrolledSubjects, selectedSubjectId]
  );

  const availableChapters = useMemo(
    () => selectedSubject?.groups.flatMap((g) => g.chapters) || [],
    [selectedSubject]
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    availableChapters[0]?.id || ''
  );

  useEffect(() => {
    if (!availableChapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId(availableChapters[0]?.id || '');
    }
  }, [availableChapters, selectedChapterId]);

  const activeChapter = useMemo(
    () => availableChapters.find((c) => c.id === selectedChapterId) || availableChapters[0],
    [availableChapters, selectedChapterId]
  );

  const [loadingLive, setLoadingLive] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // 1. Assertion-Reason state
  const [arItems, setArItems] = useState<AssertionReasonItem[]>(() =>
    ASSERTION_REASON_BANK.filter((a) => a.subjectId === 'science').slice(0, 5)
  );
  const [arAnswers, setArAnswers] = useState<Record<string, number>>({});
  const [arSubmitted, setArSubmitted] = useState(false);

  // 2. Case-Study state
  const [csItem, setCsItem] = useState<CaseStudyPassage | null>(() =>
    CASE_STUDY_BANK[0] || null
  );
  const [csAnswers, setCsAnswers] = useState<Record<string, number>>({});
  const [csSubmitted, setCsSubmitted] = useState(false);

  // 3. Subjective 2M / 3M / 5M state
  const [subjectiveMarksFilter, setSubjectiveMarksFilter] = useState<2 | 3 | 5>(3);
  const [subItems, setSubItems] = useState<SubjectiveQuestionItem[]>(() =>
    SUBJECTIVE_BANK.filter((q) => q.subjectId === 'science')
  );
  const [subIndex, setSubIndex] = useState(0);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [aiEvaluating, setAiEvaluating] = useState(false);
  const [aiEvaluation, setAiEvaluation] = useState<SubjectiveAiEvaluation | null>(null);
  const [checkedKeywords, setCheckedKeywords] = useState<string[]>([]);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [attemptSavedMsg, setAttemptSavedMsg] = useState<string | null>(null);

  const activeSubjectiveQ = subItems[subIndex] || subItems[0] || SUBJECTIVE_BANK[0];

  // Sync offline defaults when subject changes
  useEffect(() => {
    const arPool = ASSERTION_REASON_BANK.filter((a) => a.subjectId === selectedSubjectId);
    setArItems(arPool.length > 0 ? arPool : ASSERTION_REASON_BANK.slice(0, 4));
    setArAnswers({});
    setArSubmitted(false);

    const csMatch = CASE_STUDY_BANK.find((c) => c.subjectId === selectedSubjectId);
    setCsItem(csMatch || CASE_STUDY_BANK[0]);
    setCsAnswers({});
    setCsSubmitted(false);

    const subPool = SUBJECTIVE_BANK.filter((q) => q.subjectId === selectedSubjectId);
    setSubItems(subPool.length > 0 ? subPool : SUBJECTIVE_BANK.slice(0, 4));
    setSubIndex(0);
    setStudentAnswer('');
    setAiEvaluation(null);
    setCheckedKeywords([]);
    setShowModelAnswer(false);
    setAttemptSavedMsg(null);
  }, [selectedSubjectId]);

  const handleLoadLiveDrill = async () => {
    setLoadingLive(true);
    setStatusNotice(null);
    const seedToken = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    try {
      const response = await fetch('/api/board/generate-drill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drillType: subMode,
          subjectId: selectedSubject?.id || 'science',
          subjectName: selectedSubject?.name || 'Science',
          chapterId: activeChapter?.id || '',
          chapterName: activeChapter?.name || selectedSubject?.name || 'Core Concepts',
          subjectiveMarks: subjectiveMarksFilter,
          seedToken,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || 'Live AI drill unavailable right now.');
      }

      if (subMode === 'assertion_reason' && Array.isArray(data.items)) {
        setArItems(data.items);
        setArAnswers({});
        setArSubmitted(false);
        setStatusNotice(`Fresh AI Assertion-Reason set loaded for ${activeChapter?.name || selectedSubject?.name}.`);
      } else if (subMode === 'case_study' && data.item) {
        setCsItem(data.item);
        setCsAnswers({});
        setCsSubmitted(false);
        setStatusNotice(`Fresh CBSE Case-Study loaded for ${activeChapter?.name || selectedSubject?.name}.`);
      } else if (subMode === 'subjective' && Array.isArray(data.items)) {
        setSubItems(data.items);
        setSubIndex(0);
        setStudentAnswer('');
        setAiEvaluation(null);
        setCheckedKeywords([]);
        setShowModelAnswer(false);
        setAttemptSavedMsg(null);
        setStatusNotice(`Fresh ${subjectiveMarksFilter}-Mark CBSE Subjective set loaded with marking keywords.`);
      }
    } catch (err: any) {
      setStatusNotice(
        `${err?.message || 'Live AI unavailable'} — showing curated offline NCERT/CBSE bank so you can continue smoothly.`
      );
      if (subMode === 'assertion_reason') {
        const pool = ASSERTION_REASON_BANK.filter((a) => a.subjectId === selectedSubjectId);
        setArItems(pool.length > 0 ? pool : ASSERTION_REASON_BANK);
        setArAnswers({});
        setArSubmitted(false);
      } else if (subMode === 'case_study') {
        const pool = CASE_STUDY_BANK.filter((c) => c.subjectId === selectedSubjectId);
        setCsItem(pool[Math.floor(Math.random() * pool.length)] || CASE_STUDY_BANK[0]);
        setCsAnswers({});
        setCsSubmitted(false);
      } else {
        const pool = SUBJECTIVE_BANK.filter(
          (q) => q.subjectId === selectedSubjectId && q.marks === subjectiveMarksFilter
        );
        const altPool = SUBJECTIVE_BANK.filter((q) => q.subjectId === selectedSubjectId);
        setSubItems(pool.length > 0 ? pool : altPool.length > 0 ? altPool : SUBJECTIVE_BANK);
        setSubIndex(0);
        setStudentAnswer('');
        setAiEvaluation(null);
        setCheckedKeywords([]);
      }
    } finally {
      setLoadingLive(false);
    }
  };

  const handleSubmitAssertionReason = () => {
    if (arSubmitted || arItems.length === 0) return;
    setArSubmitted(true);

    const score = arItems.reduce(
      (acc, q) => (arAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );

    if (!isGuestPreview) {
      const missed: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>> =
        arItems
          .filter((q) => arAnswers[q.id] !== q.correctIndex)
          .map((q) => ({
            id: `mistake-ar-${q.id}-${Date.now()}`,
            source: 'assertion_reason',
            subjectId: q.subjectId,
            subjectName: selectedSubject?.name || q.subjectId,
            chapterId: q.chapterId,
            chapterName: q.chapterName,
            topicTag: q.topicTag,
            question: `Assertion (A): ${q.assertion} | Reason (R): ${q.reason}`,
            options: q.options,
            correctIndex: q.correctIndex,
            userSelectedIndex: arAnswers[q.id],
            expectedAnswer: `${q.options[q.correctIndex]} — ${q.explanation}`,
          }));

      const nextMistakes = mergeMistakesIntoBank(profile.mistakeBank, missed);
      onUpdateProfile(
        updateStreak({
          ...profile,
          xp: (profile.xp || 0) + score * 15 + 25,
          mistakeBank: nextMistakes,
        })
      );
    }
  };

  const handleSubmitCaseStudy = () => {
    if (!csItem || csSubmitted) return;
    setCsSubmitted(true);

    const score = csItem.subQuestions.reduce(
      (acc, sq) => (csAnswers[sq.id] === sq.correctIndex ? acc + 1 : acc),
      0
    );

    if (!isGuestPreview) {
      const missed: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>> =
        csItem.subQuestions
          .filter((sq) => csAnswers[sq.id] !== sq.correctIndex)
          .map((sq) => ({
            id: `mistake-cs-${sq.id}-${Date.now()}`,
            source: 'case_study',
            subjectId: csItem.subjectId,
            subjectName: selectedSubject?.name || csItem.subjectId,
            chapterId: csItem.chapterId,
            chapterName: csItem.chapterName,
            topicTag: csItem.title,
            question: `[Case: ${csItem.title}] ${sq.question}`,
            options: sq.options,
            correctIndex: sq.correctIndex,
            userSelectedIndex: csAnswers[sq.id],
            expectedAnswer: `${sq.options[sq.correctIndex]} — ${sq.explanation}`,
          }));

      const nextMistakes = mergeMistakesIntoBank(profile.mistakeBank, missed);
      onUpdateProfile(
        updateStreak({
          ...profile,
          xp: (profile.xp || 0) + score * 15 + 25,
          mistakeBank: nextMistakes,
        })
      );
    }
  };

  const handleRunSubjectiveCheck = async () => {
    if (!activeSubjectiveQ || !studentAnswer.trim()) return;
    setAiEvaluating(true);
    setAttemptSavedMsg(null);
    setStatusNotice(null);

    try {
      const response = await fetch('/api/board/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: selectedSubject?.name || activeSubjectiveQ.subjectId,
          chapterName: activeSubjectiveQ.chapterName,
          question: activeSubjectiveQ.question,
          studentAnswer,
          maxMarks: activeSubjectiveQ.marks,
          markingKeywords: activeSubjectiveQ.markingKeywords,
          modelAnswer: activeSubjectiveQ.modelAnswer,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success || !data?.evaluation) {
        throw new Error(data?.error || 'AI Examiner unavailable');
      }
      const evalResult: SubjectiveAiEvaluation = data.evaluation;
      setAiEvaluation(evalResult);
      setCheckedKeywords(evalResult.matchedKeywords || []);
      setShowModelAnswer(true);
    } catch {
      const offlineResult = evaluateSubjectiveOffline(
        studentAnswer,
        activeSubjectiveQ.markingKeywords,
        activeSubjectiveQ.marks
      );
      setAiEvaluation(offlineResult);
      setCheckedKeywords(offlineResult.matchedKeywords);
      setShowModelAnswer(true);
      setStatusNotice(
        'Offline CBSE Keyword Matcher used. Verify each bullet on the Marking Scheme checklist below.'
      );
    } finally {
      setAiEvaluating(false);
    }
  };

  const toggleKeywordCheck = (kw: string) => {
    setCheckedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const checklistCalculatedMarks = useMemo(() => {
    if (!activeSubjectiveQ) return 0;
    const total = Math.max(1, activeSubjectiveQ.markingKeywords.length);
    const ratio = checkedKeywords.length / total;
    return Math.min(
      activeSubjectiveQ.marks,
      Math.round(ratio * activeSubjectiveQ.marks * 2) / 2
    );
  }, [activeSubjectiveQ, checkedKeywords]);

  const handleSaveSubjectiveAttempt = () => {
    if (!activeSubjectiveQ || !studentAnswer.trim() || isGuestPreview) return;

    const finalMarks = checklistCalculatedMarks;
    const attempt: SubjectiveAttempt = {
      id: `sub-att-${Date.now()}`,
      subjectId: activeSubjectiveQ.subjectId,
      subjectName: selectedSubject?.name || activeSubjectiveQ.subjectId,
      chapterId: activeSubjectiveQ.chapterId,
      chapterName: activeSubjectiveQ.chapterName,
      marks: activeSubjectiveQ.marks,
      question: activeSubjectiveQ.question,
      studentAnswer: studentAnswer.trim(),
      aiEvaluation: aiEvaluation || undefined,
      checkedKeywords,
      finalMarks,
      attemptedAt: new Date().toISOString(),
    };

    const nextAttempts = [attempt, ...(profile.subjectiveAttempts || [])].slice(0, 60);
    let nextMistakes = profile.mistakeBank || [];

    // Automatically log low-scoring (< 70%) subjective answers into Mistake Notebook
    if (finalMarks / activeSubjectiveQ.marks < 0.7) {
      nextMistakes = mergeMistakesIntoBank(nextMistakes, [
        {
          id: `mistake-sub-${activeSubjectiveQ.id}-${Date.now()}`,
          source: 'subjective',
          subjectId: activeSubjectiveQ.subjectId,
          subjectName: selectedSubject?.name || activeSubjectiveQ.subjectId,
          chapterId: activeSubjectiveQ.chapterId,
          chapterName: activeSubjectiveQ.chapterName,
          topicTag: `${activeSubjectiveQ.marks}M Subjective · ${activeSubjectiveQ.topicTag}`,
          question: activeSubjectiveQ.question,
          userAnswerText: studentAnswer.trim(),
          expectedAnswer: activeSubjectiveQ.modelAnswer,
          keywords: activeSubjectiveQ.markingKeywords,
        },
      ]);
      setAttemptSavedMsg(
        `Saved (${finalMarks}/${activeSubjectiveQ.marks} Marks). Below 70% — flagged under Insights Improvement Topics for revision.`
      );
    } else {
      setAttemptSavedMsg(
        `Saved (${finalMarks}/${activeSubjectiveQ.marks} Marks) and +30 XP earned.`
      );
    }

    onUpdateProfile(
      updateStreak({
        ...profile,
        xp: (profile.xp || 0) + 30,
        subjectiveAttempts: nextAttempts,
        mistakeBank: nextMistakes,
      })
    );
  };

  const wordCount = studentAnswer.trim()
    ? studentAnswer.trim().split(/\s+/).length
    : 0;

  const zone = activeChapter
    ? activeChapter.priorityZone || getChapterPriorityZone(activeChapter.id)
    : undefined;

  return (
    <div className="space-y-5">
      {/* Top Config Bar */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] self-start max-w-full">
            <button
              type="button"
              onClick={() => setSubMode('assertion_reason')}
              className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-normal text-center max-w-full ${
                subMode === 'assertion_reason'
                  ? 'bg-cyan-500 border-cyan-300/70 text-slate-950 font-black'
                  : 'border-blue-500/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Assertion-Reason Drills
            </button>
            <button
              type="button"
              onClick={() => setSubMode('case_study')}
              className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-normal text-center max-w-full ${
                subMode === 'case_study'
                  ? 'bg-cyan-500 border-cyan-300/70 text-slate-950 font-black'
                  : 'border-blue-500/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Case-Study Passages
            </button>
            <button
              type="button"
              onClick={() => setSubMode('subjective')}
              className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-normal text-center max-w-full ${
                subMode === 'subjective'
                  ? 'bg-cyan-500 border-cyan-300/70 text-slate-950 font-black'
                  : 'border-blue-500/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Subjective Answer Studio (2M · 3M · 5M)
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadLiveDrill}
            disabled={loadingLive}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-blue-500/70 disabled:opacity-60 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 self-start lg:self-auto cursor-pointer whitespace-normal text-center max-w-full"
          >
            {loadingLive ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Generate Fresh AI Board Drill</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="min-w-0">
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              Subject
            </label>
            <select
              value={selectedSubject?.id || ''}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
            >
              {enrolledSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              Chapter
            </label>
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
            >
              {availableChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch {ch.no}: {ch.name}
                </option>
              ))}
            </select>
            {zone && (
              <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                {PRIORITY_ZONE_META[zone].emoji} {PRIORITY_ZONE_META[zone].label} ·{' '}
                {PRIORITY_ZONE_META[zone].weightageLabel}
              </p>
            )}
          </div>

          {subMode === 'subjective' ? (
            <div>
              <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                Question Weightage
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([2, 3, 5] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSubjectiveMarksFilter(m)}
                    className={`py-2 rounded-xl border font-mono tabular-nums text-xs font-extrabold cursor-pointer ${
                      subjectiveMarksFilter === m
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-color)]'
                    }`}
                  >
                    {m} Marks
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-end">
              <div className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                50% CBSE Board Weightage · Competency &amp; Reasoning Practice
              </div>
            </div>
          )}
        </div>

        {statusNotice && (
          <div className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]/60 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* SUB-MODE 1: ASSERTION-REASON DRILL                                */}
      {/* ================================================================= */}
      {subMode === 'assertion_reason' && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
            <div>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Standard CBSE Section A Format · Options A–D
              </p>
              <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                Assertion-Reason Reasoning Practice ({arItems.length} Questions)
              </h3>
            </div>
            {arSubmitted && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setArAnswers({});
                    setArSubmitted(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500 border border-rose-500/80 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Retry Set</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {arItems.map((item, idx) => {
              const selected = arAnswers[item.id];
              const isCorrect = selected === item.correctIndex;
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span>
                      Q{idx + 1} · {item.chapterName} · {item.topicTag}
                    </span>
                    {arSubmitted && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isCorrect ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct' : 'Missed · Added to Notebook'}</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <p className="font-bold text-[var(--text-primary)]">
                      Assertion (A): {item.assertion}
                    </p>
                    <p className="font-semibold text-[var(--text-secondary)]">
                      Reason (R): {item.reason}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {item.options.map((opt, oIdx) => {
                      const letter = String.fromCharCode(65 + oIdx);
                      const picked = selected === oIdx;
                      const showRight = arSubmitted && oIdx === item.correctIndex;
                      const showWrong = arSubmitted && picked && oIdx !== item.correctIndex;
                      return (
                        <button
                          key={`${item.id}-${oIdx}`}
                          type="button"
                          disabled={arSubmitted}
                          onClick={() =>
                            setArAnswers((prev) => ({ ...prev, [item.id]: oIdx }))
                          }
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 transition-colors cursor-pointer ${
                            showRight
                              ? 'bg-emerald-500/15 border-emerald-500 text-[var(--text-primary)]'
                              : showWrong
                              ? 'bg-rose-500/15 border-rose-500 text-[var(--text-primary)]'
                              : picked
                              ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                              : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-cyan-400/50'
                          }`}
                        >
                          <span className="font-mono font-black text-cyan-400 shrink-0">
                            {letter}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {arSubmitted && (
                    <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]/60">
                      Explanation: {item.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!arSubmitted && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSubmitAssertionReason}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 font-black text-xs sm:text-sm cursor-pointer whitespace-normal text-center max-w-full"
              >
                Check Assertion-Reason Answers ({Object.keys(arAnswers).length}/{arItems.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-MODE 2: CASE-STUDY PASSAGE RUNNER                             */}
      {/* ================================================================= */}
      {subMode === 'case_study' && csItem && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Passage Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-3">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              CBSE Section E · {csItem.chapterName} · 4 Marks
            </p>
            <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
              {csItem.title}
            </h3>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
              {csItem.passage}
            </p>
          </div>

          {/* 4 Sub-Questions */}
          <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
              <h4 className="text-base font-extrabold text-[var(--text-primary)]">
                Case-Based Questions ({csItem.subQuestions.length} × 1 Mark)
              </h4>
              {csSubmitted && (
                <span className="font-mono tabular-nums text-sm font-black text-emerald-400">
                  Score:{' '}
                  {
                    csItem.subQuestions.filter((sq) => csAnswers[sq.id] === sq.correctIndex)
                      .length
                  }
                  /{csItem.subQuestions.length}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {csItem.subQuestions.map((sq, idx) => {
                const picked = csAnswers[sq.id];
                const isRight = picked === sq.correctIndex;
                return (
                  <div
                    key={sq.id}
                    className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {idx + 1}. {sq.question}
                      </p>
                      {csSubmitted && (
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            isRight ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isRight ? '1/1' : '0/1'}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {sq.options.map((opt, oIdx) => {
                        const chosen = picked === oIdx;
                        const showOk = csSubmitted && oIdx === sq.correctIndex;
                        const showBad = csSubmitted && chosen && oIdx !== sq.correctIndex;
                        return (
                          <button
                            key={`${sq.id}-${oIdx}`}
                            type="button"
                            disabled={csSubmitted}
                            onClick={() =>
                              setCsAnswers((prev) => ({ ...prev, [sq.id]: oIdx }))
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                              showOk
                                ? 'bg-emerald-500/15 border-emerald-500 text-[var(--text-primary)]'
                                : showBad
                                ? 'bg-rose-500/15 border-rose-500 text-[var(--text-primary)]'
                                : chosen
                                ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                                : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)]'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                    {csSubmitted && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Solution: {sq.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              {!csSubmitted ? (
                <button
                  type="button"
                  onClick={handleSubmitCaseStudy}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
                >
                  Submit Case Study
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleLoadLiveDrill}
                    className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Next Case Study
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-MODE 3: SUBJECTIVE 2M / 3M / 5M HYBRID AI + CHECKLIST STUDIO  */}
      {/* ================================================================= */}
      {subMode === 'subjective' && activeSubjectiveQ && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Question Stage & Answer Editor */}
          <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                {activeSubjectiveQ.chapterName} · {activeSubjectiveQ.marks} Marks ·{' '}
                {activeSubjectiveQ.marks === 2
                  ? 'Recommended: 30–40 words'
                  : activeSubjectiveQ.marks === 3
                  ? 'Recommended: 50–80 words'
                  : 'Recommended: 80–120 words'}
              </div>
              <div className="flex items-center gap-1.5">
                {subItems.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSubIndex(idx);
                      setStudentAnswer('');
                      setAiEvaluation(null);
                      setCheckedKeywords([]);
                      setShowModelAnswer(false);
                      setAttemptSavedMsg(null);
                    }}
                    className={`w-7 h-7 rounded-lg font-mono tabular-nums text-xs font-bold border cursor-pointer ${
                      idx === subIndex
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] leading-relaxed">
              {activeSubjectiveQ.question}
            </h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Write your board answer in clear points</span>
                </span>
                <span className="font-mono tabular-nums">{wordCount} words</span>
              </div>
              <textarea
                value={studentAnswer}
                onChange={(e) => setStudentAnswer(e.target.value)}
                rows={7}
                placeholder="Write NCERT equations, definitions, or bullet points here..."
                className="w-full px-3.5 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:outline-none focus:border-cyan-400 text-sm text-[var(--text-primary)] leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowModelAnswer((p) => !p)}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{showModelAnswer ? 'Hide Model Answer' : 'View Model Answer'}</span>
              </button>

              <button
                type="button"
                disabled={aiEvaluating || !studentAnswer.trim()}
                onClick={handleRunSubjectiveCheck}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-cyan-300/70 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer whitespace-normal text-center max-w-full"
              >
                {aiEvaluating ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0" />
                )}
                <span>Check Keywords with AI Examiner</span>
              </button>
            </div>

            {showModelAnswer && (
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5">
                <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Topper / NCERT Model Answer ({activeSubjectiveQ.marks} Marks)</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-line leading-relaxed">
                  {activeSubjectiveQ.modelAnswer}
                </p>
              </div>
            )}
          </div>

          {/* Right: Hybrid AI Feedback + Interactive CBSE Marking Scheme Checklist */}
          <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
              <div>
                <h4 className="text-sm font-extrabold text-[var(--text-primary)]">
                  CBSE Marking Scheme &amp; AI Review
                </h4>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Tick every key point you included or verify AI keyword matches
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-xl font-black text-cyan-400">
                  {checklistCalculatedMarks}/{activeSubjectiveQ.marks}
                </div>
                <div className="text-[10px] text-[var(--text-secondary)]">Final Score</div>
              </div>
            </div>

            {aiEvaluation && (
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[var(--text-primary)]">
                    {aiEvaluation.mode === 'ai'
                      ? 'AI Examiner Assessment'
                      : 'Offline Keyword Match'}
                  </span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    Suggested: {aiEvaluation.awardedMarks}/{aiEvaluation.maxMarks}
                  </span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {aiEvaluation.examinerFeedback}
                </p>
                {aiEvaluation.missingKeywords.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="font-bold text-amber-400">
                      Missing Keywords to Add:
                    </div>
                    <ul className="space-y-1 text-[var(--text-secondary)] list-disc pl-4">
                      {aiEvaluation.missingKeywords.map((mk, idx) => (
                        <li key={idx}>{mk}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                CBSE Value-Point Checklist ({checkedKeywords.length}/
                {activeSubjectiveQ.markingKeywords.length})
              </div>
              {activeSubjectiveQ.markingKeywords.map((kw, idx) => {
                const isChecked = checkedKeywords.includes(kw);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleKeywordCheck(kw)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-[var(--text-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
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
                    <span className="leading-snug">{kw}</span>
                  </button>
                );
              })}
            </div>

            {attemptSavedMsg && (
              <p className="text-xs font-semibold text-emerald-400">
                {attemptSavedMsg}
              </p>
            )}

            <button
              type="button"
              disabled={!studentAnswer.trim() || isGuestPreview}
              onClick={handleSaveSubjectiveAttempt}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
            >
              Save Checked Score ({checklistCalculatedMarks}/{activeSubjectiveQ.marks})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
