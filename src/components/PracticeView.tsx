import React, { useState, useEffect, useMemo } from 'react';
import {
  BoardPracticeTab,
  MistakeEntry,
  Profile,
  LanguageMode,
  QuizQuestion,
  QuizAttempt,
} from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import { getChapterPriorityZone, PRIORITY_ZONE_META } from '../data/priorityZones';
import { updateStreak } from '../utils/storage';
import { CardSnowCap, CardSectionSnowfall } from './seasonal/CardSnowOverlay';
import { mergeMistakesIntoBank } from './practice/mistakeUtils';
import {
  buildDigrajChapterTest,
  buildDigrajTestSet,
  DIGRAJ_STREAM_OPTIONS,
  DigrajSstStream,
} from '../data/digrajTestBank';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Compass,
  Shuffle,
} from 'lucide-react';
import { fireCelebrationConfetti } from '../utils/winterSeason';
import { InfoTooltip } from './InfoTooltip';

interface PracticeViewProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  initialTab?: BoardPracticeTab;
  initialSubjectId?: string;
  initialChapterId?: string;
  initialMcqSource?: 'standard' | 'digraj';
  initialPresetStamp?: number;
  onNavigateToChapter?: (subjectId: string, chapterId: string) => void;
  language?: LanguageMode;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  initialChapterId,
  initialPresetStamp,
}) => {
  const sstSubject = useMemo(
    () => CLASS_10_SUBJECTS.find((s) => s.id === 'sst') || CLASS_10_SUBJECTS[0],
    []
  );

  const availableChapters = useMemo(
    () => sstSubject?.groups.flatMap((g) => g.chapters) || [],
    [sstSubject]
  );

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    initialChapterId || availableChapters[0]?.id || 'sst_hist_1'
  );

  const [sstScope, setSstScope] = useState<'chapter' | 'stream'>(
    initialChapterId ? 'chapter' : 'stream'
  );
  const [sstStream, setSstStream] = useState<DigrajSstStream>('all');

  useEffect(() => {
    if (!availableChapters.some((ch) => ch.id === selectedChapterId)) {
      setSelectedChapterId(availableChapters[0]?.id || 'sst_hist_1');
    }
  }, [availableChapters, selectedChapterId]);

  const [quizNotice, setQuizNotice] = useState<string | null>(null);
  const [quizTitle, setQuizTitle] = useState<string>('');
  const [quizMode, setQuizMode] = useState<'chapter' | 'random'>('stream' === 'stream' ? 'random' : 'chapter');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [quizStartedAt, setQuizStartedAt] = useState<number>(0);

  const resetActiveQuizState = () => {
    setQuestions([]);
    setQuizTitle('');
    setQuizNotice(null);
    setAnswers({});
    setCurrentIdx(0);
    setIsSubmitted(false);
  };

  useEffect(() => {
    if (initialChapterId && availableChapters.some((c) => c.id === initialChapterId)) {
      setSelectedChapterId(initialChapterId);
      setSstScope('chapter');
    } else if (initialPresetStamp !== undefined) {
      setSstScope('stream');
      setSstStream('all');
    }
    if (initialPresetStamp !== undefined) {
      resetActiveQuizState();
    }
  }, [initialChapterId, initialPresetStamp, availableChapters]);

  const startDigrajTest = (
    scopeToRun: 'chapter' | 'stream',
    overrideStream?: DigrajSstStream
  ) => {
    setQuizNotice(null);
    setQuestions([]);
    setAnswers({});
    setCurrentIdx(0);
    setIsSubmitted(false);
    setQuizMode(scopeToRun === 'stream' ? 'random' : 'chapter');

    const chosenChapter =
      availableChapters.find((c) => c.id === selectedChapterId) || availableChapters[0];
    const seedToken = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (scopeToRun === 'stream' || Boolean(overrideStream)) {
      const streamKey: DigrajSstStream = overrideStream || sstStream;
      const streamMeta = DIGRAJ_STREAM_OPTIONS.find((s) => s.key === streamKey);
      const dsrQuestions = buildDigrajTestSet(streamKey, seedToken, 10);
      setQuizTitle(`DIGRAJ SINGH RAJPUT test · ${streamMeta?.label || 'All 4 SST Books'}`);
      setQuestions(dsrQuestions);
      setQuizNotice(
        `DIGRAJ SINGH RAJPUT test loaded (${streamMeta?.label || 'All 4 Books'}) — practice untimed at your own pace.`
      );
    } else {
      const targetChapterId = chosenChapter?.id || 'sst_hist_1';
      const targetChapterName = chosenChapter?.name || 'Social Science (SST)';
      const dsrChapterQuestions = buildDigrajChapterTest(targetChapterId, seedToken, 10);
      setQuizTitle(`DIGRAJ SINGH RAJPUT test · ${targetChapterName}`);
      setQuestions(dsrChapterQuestions);
      setQuizNotice(
        `DIGRAJ SINGH RAJPUT test locked to "${targetChapterName}" — complete all questions cleanly inside Goalbeam.`
      );
    }

    setQuizStartedAt(Date.now());
  };

  const handleSubmitQuiz = () => {
    if (isSubmitted || questions.length === 0) return;
    setIsSubmitted(true);

    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - quizStartedAt) / 1000));
    const xpEarned = score * 15 + 50;

    if (score >= Math.ceil(questions.length * 0.7)) {
      try {
        fireCelebrationConfetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore confetti errors in headless browsers
      }
    }

    if (!isGuestPreview) {
      const chosenChapter = availableChapters.find((c) => c.id === selectedChapterId);
      const streamMeta = DIGRAJ_STREAM_OPTIONS.find((s) => s.key === sstStream);
      const attemptChapterName =
        sstScope === 'stream'
          ? `DIGRAJ SINGH RAJPUT test · ${streamMeta?.label || 'All 4 SST Books'}`
          : `DIGRAJ SINGH RAJPUT test · ${chosenChapter?.name || 'SST Chapter'}`;

      const attempt: QuizAttempt = {
        id: `quiz-${Date.now()}`,
        subjectId: 'sst',
        subjectName: 'Social Science (SST)',
        chapterName: attemptChapterName,
        mode: quizMode,
        score,
        totalQuestions: questions.length,
        xpEarned,
        timeSpentSeconds,
        completedAt: new Date().toISOString(),
      };

      const missedMcqs: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>> =
        questions
          .filter((q) => answers[q.id] !== q.correctIndex)
          .map((q) => ({
            id: `mistake-dsr-${q.id}-${Date.now()}`,
            source: 'mcq',
            subjectId: 'sst',
            subjectName: 'Social Science (SST)',
            chapterId: sstScope === 'stream' ? '' : chosenChapter?.id || '',
            chapterName:
              sstScope === 'stream' ? q.topicTag : chosenChapter?.name || q.topicTag,
            topicTag: q.topicTag,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            userSelectedIndex: answers[q.id],
            expectedAnswer: `${q.options[q.correctIndex]} — ${q.explanation}`,
          }));

      const nextHistory = [attempt, ...(profile.quizHistory || [])].slice(0, 40);
      const nextMistakes = mergeMistakesIntoBank(profile.mistakeBank, missedMcqs);
      const updated = updateStreak({
        ...profile,
        xp: (profile.xp || 0) + xpEarned,
        focusPoints: (profile.focusPoints || 0) + xpEarned,
        quizHistory: nextHistory,
        mistakeBank: nextMistakes,
      });
      onUpdateProfile(updated);
    }
  };

  const recentAttempts = profile.quizHistory || [];
  const averageAccuracy = useMemo(() => {
    if (recentAttempts.length === 0) return 0;
    const sum = recentAttempts.reduce(
      (acc, a) => acc + (a.score / Math.max(1, a.totalQuestions)) * 100,
      0
    );
    return Math.round(sum / recentAttempts.length);
  }, [recentAttempts]);

  const currentQuestion = questions[currentIdx] || null;
  const quizScore = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  return (
    <div className="space-y-5 pb-16 sm:pb-20 animate-in fade-in min-w-0">
      {/* Compact Header Banner */}
      <div
        data-guide-target="practice-controls"
        className="relative overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6 shadow-sm space-y-2.5"
      >
        <CardSnowCap variant="wide" />
        <CardSectionSnowfall density="hero" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--text-muted)] mb-0.5">
              Class 10 {profile.board || 'CBSE'} · Social Science Practice
            </p>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-400 shrink-0" />
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)] [text-wrap:balance]">
                DIGRAJ SINGH RAJPUT SST Test
              </h1>
              <InfoTooltip
                text="Focused untimed Class 10 Social Science practice from the Digraj Singh Rajput bank across History, Geography, Political Science, Economics, or specific NCERT chapters."
                label="Digraj SST Test details"
              />
            </div>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-amber-400/50 text-amber-300 text-xs font-bold self-start md:self-auto shrink-0">
            In-App SST Practice · Untimed
          </span>
        </div>
      </div>

      <div
        data-guide-target="practice-mode-tabs"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left Configuration Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Configure DIGRAJ SST Test</span>
            </h2>

            <div className="space-y-3">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[var(--text-secondary)]">
                  Test Scope
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => {
                      setSstScope('chapter');
                      resetActiveQuizState();
                    }}
                    className={`px-2.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      sstScope === 'chapter'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Specific Chapter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSstScope('stream');
                      resetActiveQuizState();
                    }}
                    className={`px-2.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      sstScope === 'stream'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Book / All 4 Books
                  </button>
                </div>
              </div>

              {sstScope === 'chapter' ? (
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    SST Chapter
                  </label>
                  <select
                    value={selectedChapterId}
                    onChange={(e) => {
                      setSelectedChapterId(e.target.value);
                      resetActiveQuizState();
                    }}
                    className="w-full min-w-0 max-w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:border-cyan-400"
                  >
                    {availableChapters.map((ch) => {
                      const zone = ch.priorityZone || getChapterPriorityZone(ch.id);
                      const zonePrefix = zone ? `${PRIORITY_ZONE_META[zone].emoji} ` : '';
                      const zoneSuffix = zone ? ` · ${PRIORITY_ZONE_META[zone].shortLabel}` : '';
                      return (
                        <option key={ch.id} value={ch.id}>
                          {zonePrefix}Ch {ch.no}: {ch.name}
                          {zoneSuffix}
                        </option>
                      );
                    })}
                  </select>
                  {(() => {
                    const activeCh = availableChapters.find((c) => c.id === selectedChapterId);
                    const zone = activeCh
                      ? activeCh.priorityZone || getChapterPriorityZone(activeCh.id)
                      : undefined;
                    if (!zone) return null;
                    const meta = PRIORITY_ZONE_META[zone];
                    return (
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] flex-wrap">
                        <span className={`px-2 py-0.5 rounded font-bold ${meta.badgeClass}`}>
                          {meta.emoji} {meta.label}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {meta.weightageLabel} · {meta.actionHint}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">
                    Select SST Book / Stream
                  </label>
                  <div className="space-y-1.5">
                    {DIGRAJ_STREAM_OPTIONS.map((opt) => {
                      const isSelected = sstStream === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setSstStream(opt.key);
                            resetActiveQuizState();
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400/15 border-amber-400 text-[var(--text-primary)]'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-amber-400/50'
                          }`}
                        >
                          <div className="text-xs font-extrabold text-[var(--text-primary)]">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                            {opt.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => startDigrajTest(sstScope)}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-blue-500/70 text-[var(--text-inverse)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-normal text-center max-w-full"
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span>
                  {sstScope === 'stream'
                    ? 'Start DIGRAJ SST Test'
                    : 'Start Chapter DIGRAJ SST Test'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSstScope('stream');
                  setSstStream('all');
                  startDigrajTest('stream', 'all');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--bg-elevated)] hover:border-amber-400 border border-amber-500/70 text-[var(--text-primary)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-normal text-center max-w-full"
              >
                <Shuffle className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                <span>All 4 SST Books DSR Test</span>
              </button>
            </div>
          </div>

          {/* Quiz Performance Summary */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                SST Practice Summary
              </h3>
              <span className="text-xs font-mono tabular-nums font-bold text-cyan-400">
                {recentAttempts.length} Tests
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <div className="text-lg font-black font-mono tabular-nums text-[var(--text-primary)]">
                  {averageAccuracy}%
                </div>
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Avg Accuracy
                </div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <div className="text-lg font-black font-mono tabular-nums text-emerald-400">
                  {profile.xp || 0}
                </div>
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Total XP Earned
                </div>
              </div>
            </div>

            {recentAttempts.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-color)]/60 space-y-2">
                <div className="text-xs font-bold text-[var(--text-secondary)]">
                  Recent Tests
                </div>
                {recentAttempts.slice(0, 3).map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 text-xs py-1"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)] truncate">
                        {att.chapterName}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {att.subjectName} · {new Date(att.completedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums font-black text-cyan-400 shrink-0">
                      {att.score}/{att.totalQuestions}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Digraj SST Stage */}
        <div className="lg:col-span-8">
          {questions.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center mx-auto">
                <Compass className="w-6 h-6 text-amber-400" />
              </div>
              <div className="space-y-1.5 max-w-lg mx-auto">
                <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                  DIGRAJ SINGH RAJPUT test — Ready (Class 10 SST)
                </h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  Select any Social Science chapter or book on the left (History, Geography, Political Science, Economics, or All 4 Books) and start an untimed practice session directly inside Goalbeam.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startDigrajTest(sstScope)}
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 border border-blue-500/70 text-[var(--text-inverse)] font-bold text-xs sm:text-sm cursor-pointer whitespace-normal text-center max-w-full"
                >
                  {sstScope === 'stream'
                    ? 'Launch DIGRAJ SST Test'
                    : 'Launch Chapter DIGRAJ SST Test'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSstScope('stream');
                    setSstStream('all');
                    startDigrajTest('stream', 'all');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-amber-500/70 hover:border-amber-400 text-[var(--text-primary)] font-bold text-xs sm:text-sm cursor-pointer whitespace-normal text-center max-w-full"
                >
                  Full All-4-Books DSR Test
                </button>
              </div>
            </div>
          ) : !isSubmitted && currentQuestion ? (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
              {quizNotice && (
                <div className="rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-2 border bg-amber-500/10 border-amber-400/35 text-amber-200">
                  <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{quizNotice}</span>
                </div>
              )}

              {/* Quiz Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]/60">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">
                    {quizTitle} · {currentQuestion.topicTag} · {currentQuestion.difficulty}
                  </div>
                  <div className="text-sm font-black font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                    Question {currentIdx + 1} of {questions.length}
                  </div>
                </div>
              </div>

              {/* Progress Step Bar */}
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      aria-label={`Jump to question ${idx + 1}`}
                      className={`h-8 rounded-lg font-mono tabular-nums text-xs font-bold transition-all cursor-pointer border ${
                        isCurrent
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : isAnswered
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Question Prompt */}
              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-relaxed break-words">
                  {currentQuestion.question}
                </h3>

                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx);
                    const isSelected = answers[currentQuestion.id] === optIdx;
                    return (
                      <button
                        key={`${currentQuestion.id}-${optIdx}`}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: optIdx,
                          }));
                          if (!isGuestPreview) {
                            onUpdateProfile(updateStreak(profile));
                          }
                        }}
                        className={`w-full min-h-[44px] text-left px-4 py-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)] font-bold'
                            : 'bg-[var(--bg-elevated)]/70 border-[var(--border-color)] hover:border-cyan-400/50 text-[var(--text-primary)] font-medium'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-mono font-black flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="text-sm leading-snug break-words flex-1">
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]/60">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 disabled:opacity-40 text-xs font-bold text-[var(--text-primary)] cursor-pointer whitespace-normal"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>Previous</span>
                </button>

                <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                  Answered: {Object.keys(answers).length}/{questions.length}
                </div>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((p) => Math.min(questions.length - 1, p + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-cyan-300/70 text-slate-950 text-xs font-black cursor-pointer whitespace-normal"
                  >
                    <span>Next Question</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 text-xs font-black cursor-pointer whitespace-normal text-center max-w-full"
                  >
                    <span>
                      Submit DIGRAJ SST Test ({Object.keys(answers).length}/{questions.length})
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Post-Test Results & Explanations (100% In-App) */
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>DIGRAJ SINGH RAJPUT test Completed</span>
                  </div>
                  <h3 className="text-2xl font-black font-mono tabular-nums text-[var(--text-primary)] mt-1">
                    Score: {quizScore} / {questions.length} (
                    {Math.round((quizScore / Math.max(1, questions.length)) * 100)}%)
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {isGuestPreview
                      ? 'Create a profile in Setup to save your XP, accuracy history, and daily streak.'
                      : `+${quizScore * 15 + 50} XP earned and daily study streak synced.`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startDigrajTest(sstScope)}
                    className="px-4 py-2.5 rounded-xl border font-black text-xs flex items-center gap-1.5 cursor-pointer whitespace-normal text-center max-w-full bg-amber-400 hover:bg-amber-300 border-rose-500/80 text-slate-950"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Retake DIGRAJ SST Test</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Questions aligned with Class 10 NCERT Social Science textbooks and Digraj Singh Rajput SST board curriculum. Weak areas are logged in Insights automatically.
                </span>
              </div>

              {/* Per-Question Answer Review */}
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const userChoice = answers[q.id];
                  const isCorrect = userChoice === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs font-semibold text-[var(--text-secondary)]">
                          Question {idx + 1} · {q.topicTag} · {q.difficulty}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-black shrink-0 ${
                            isCorrect ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Correct</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Incorrect</span>
                            </>
                          )}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {q.question}
                      </p>

                      <div className="text-xs space-y-1">
                        {userChoice !== undefined && !isCorrect && (
                          <div className="text-rose-400 font-semibold">
                            Your answer: {q.options[userChoice]}
                          </div>
                        )}
                        <div className="text-emerald-400 font-bold">
                          Correct answer: {q.options[q.correctIndex]}
                        </div>
                      </div>

                      <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] rounded-xl p-3 leading-relaxed">
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
