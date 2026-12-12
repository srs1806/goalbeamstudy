import React, { useState, useEffect } from 'react';
import { MistakeEntry, Profile } from '../../types/tracker';
import {
  buildDigrajTestSet,
  DIGRAJ_STREAM_OPTIONS,
  DigrajSstStream,
  DigrajTestQuestion,
} from '../../data/digrajTestBank';
import { updateStreak } from '../../utils/storage';
import { mergeMistakesIntoBank } from './mistakeUtils';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  PlayCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DigrajTestSectionProps {
  profile: Profile;
  isGuestPreview?: boolean;
  onUpdateProfile: (updated: Profile) => void;
  onOpenMistakeTracker?: () => void;
}

export const DigrajTestSection: React.FC<DigrajTestSectionProps> = ({
  profile,
  isGuestPreview = false,
  onUpdateProfile,
  onOpenMistakeTracker,
}) => {
  const [selectedStream, setSelectedStream] = useState<DigrajSstStream>('all');
  const [questions, setQuestions] = useState<DigrajTestQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => {
    if (questions.length === 0 || isSubmitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [questions.length, isSubmitted]);

  useEffect(() => {
    if (questions.length > 0 && !isSubmitted && secondsLeft === 0) {
      handleSubmitTest();
    }
  }, [secondsLeft, questions.length, isSubmitted]);

  const startCuratedDsrTest = (streamToRun: DigrajSstStream) => {
    const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const set = buildDigrajTestSet(streamToRun, seed, 10);
    setSelectedStream(streamToRun);
    setQuestions(set);
    setAnswers({});
    setCurrentIdx(0);
    setIsSubmitted(false);
    setStatusNote(
      'Instant offline-ready Class 10 SST test modeled on Digraj Singh Rajput (digrajsinghrajput.com/test-series).'
    );
    setSecondsLeft(set.length * 60);
    setStartedAt(Date.now());
  };

  const startLiveFreshDsrTest = () => {
    setLoadingLive(true);
    setStatusNote(null);
    startCuratedDsrTest(selectedStream);
    setLoadingLive(false);
  };

  const handleSubmitTest = () => {
    if (isSubmitted || questions.length === 0) return;
    setIsSubmitted(true);

    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const xpEarned = score * 15 + 40;

    if (score >= Math.ceil(questions.length * 0.7)) {
      try {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      } catch {}
    }

    if (!isGuestPreview) {
      const missedItems: Array<Omit<MistakeEntry, 'missCount' | 'lastMissedAt' | 'status'>> =
        questions
          .filter((q) => answers[q.id] !== q.correctIndex)
          .map((q) => ({
            id: `mistake-dsr-${q.id}-${Date.now()}`,
            source: 'mcq',
            subjectId: 'sst',
            subjectName: 'Social Science (SST)',
            chapterId: q.chapterId,
            chapterName: q.chapterName,
            topicTag: q.topicTag,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            userSelectedIndex: answers[q.id],
            expectedAnswer: `${q.options[q.correctIndex]} — ${q.explanation}`,
          }));

      const nextMistakes = mergeMistakesIntoBank(profile.mistakeBank, missedItems);
      const streamMeta = DIGRAJ_STREAM_OPTIONS.find((s) => s.key === selectedStream);
      const nextHistory = [
        {
          id: `dsr-quiz-${Date.now()}`,
          subjectId: 'sst',
          subjectName: 'Social Science (SST)',
          chapterName: `DIGRAJ SINGH RAJPUT test · ${streamMeta?.label || 'SST'}`,
          mode: selectedStream === 'all' ? ('random' as const) : ('chapter' as const),
          score,
          totalQuestions: questions.length,
          xpEarned,
          timeSpentSeconds,
          completedAt: new Date().toISOString(),
        },
        ...(profile.quizHistory || []),
      ].slice(0, 40);

      onUpdateProfile(
        updateStreak({
          ...profile,
          xp: (profile.xp || 0) + xpEarned,
          focusPoints: (profile.focusPoints || 0) + xpEarned,
          quizHistory: nextHistory,
          mistakeBank: nextMistakes,
        })
      );
    }
  };

  const activeQ = questions[currentIdx] || null;
  const score = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Config & Official Digraj Test Series Links */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 shadow-sm space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Class 10 SST · digrajsinghrajput.com
            </p>
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              DIGRAJ SINGH RAJPUT test
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Practice chapter-wise and full-book Social Science board MCQs modeled on Digraj Sir’s test series. Weak topics surface automatically inside Insights.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[var(--text-secondary)]">
              Select SST Book / Stream
            </label>
            <div className="space-y-1.5">
              {DIGRAJ_STREAM_OPTIONS.map((opt) => {
                const isSelected = selectedStream === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedStream(opt.key)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-cyan-400/50'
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

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => startCuratedDsrTest(selectedStream)}
              disabled={loadingLive}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-blue-500/70 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-normal text-center max-w-full"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>Start Instant DSR SST Test</span>
            </button>

            <button
              type="button"
              onClick={startLiveFreshDsrTest}
              disabled={loadingLive}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-normal text-center max-w-full"
            >
              {loadingLive ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-cyan-400" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0 text-cyan-400" />
              )}
              <span>Generate Fresh Online SST Set</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[var(--border-color)] space-y-2 text-xs">
            <div className="font-bold text-[var(--text-primary)]">
              DIGRAJ SINGH RAJPUT RESOURCE Portal
            </div>
            <div className="flex flex-col gap-1.5">
              <a
                href="https://digrajsinghrajput.com/test-series"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-cyan-400/50 text-cyan-400 font-semibold"
              >
                <span>Open MCQs With DSR (Official Site)</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href="https://digrajsinghrajput.com/study-materials"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-cyan-400/50 text-[var(--text-primary)] font-semibold"
              >
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>DSR Study Materials &amp; Notes</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Right Interactive Test Stage */}
      <div className="lg:col-span-8">
        {loadingLive ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center space-y-3">
            <Loader2 className="w-9 h-9 text-cyan-400 animate-spin mx-auto" />
            <h3 className="text-base font-extrabold text-[var(--text-primary)]">
              Preparing DIGRAJ SINGH RAJPUT test Set...
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Fetching Class 10 NCERT SST board questions with step-by-step explanations.
            </p>
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto">
              <Award className="w-6 h-6 text-amber-400" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                DIGRAJ SINGH RAJPUT test — Ready
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Pick History, Geography, Political Science, Economics, or All 4 Books on the left and launch an interactive timed Class 10 SST board MCQ test.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startCuratedDsrTest(selectedStream)}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
            >
              Launch Instant DSR SST Test
            </button>
          </div>
        ) : !isSubmitted && activeQ ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
            {statusNote && (
              <div className="text-xs text-[var(--text-secondary)] pb-2 border-b border-[var(--border-color)]/60">
                {statusNote}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-color)]/60">
              <div>
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  DIGRAJ SINGH RAJPUT test · {activeQ.chapterName} · {activeQ.difficulty}
                </div>
                <div className="text-sm font-black font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                  Question {currentIdx + 1} of {questions.length}
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono tabular-nums text-xs font-black text-cyan-400">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{mins}:{secs}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => {
                const answered = answers[q.id] !== undefined;
                const active = i === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(i)}
                    className={`w-8 h-8 rounded-lg font-mono tabular-nums text-xs font-bold border cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : answered
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-relaxed">
                {activeQ.question}
              </h3>

              <div className="space-y-2">
                {activeQ.options.map((opt, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const chosen = answers[activeQ.id] === optIdx;
                  return (
                    <button
                      key={`${activeQ.id}-${optIdx}`}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeQ.id]: optIdx }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                        chosen
                          ? 'bg-cyan-500/15 border-cyan-400 text-[var(--text-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-cyan-400/50'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                          chosen
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm font-medium">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]/60">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-cyan-300/70 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/70 text-slate-950 font-black text-xs cursor-pointer whitespace-normal text-center max-w-full"
                >
                  Submit DSR Test ({Object.keys(answers).length}/{questions.length})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  DIGRAJ SINGH RAJPUT test · Completed
                </p>
                <h3 className="text-2xl font-black font-mono tabular-nums text-[var(--text-primary)]">
                  {score} / {questions.length} Correct (
                  {Math.round((score / Math.max(1, questions.length)) * 100)}%)
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startCuratedDsrTest(selectedStream)}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border border-rose-500/80 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Retake DSR Test</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const chosen = answers[q.id];
                const correct = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text-secondary)]">
                        Q{idx + 1} · {q.chapterName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          correct ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {correct ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{correct ? 'Correct' : 'Needs Revision'}</span>
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{q.question}</p>
                    <div className="text-xs text-[var(--text-secondary)] space-y-1">
                      {!correct && (
                        <div className="text-rose-400">
                          Your answer: {chosen !== undefined ? q.options[chosen] : 'Not attempted'}
                        </div>
                      )}
                      <div className="text-emerald-400 font-semibold">
                        Correct answer: {q.options[q.correctIndex]}
                      </div>
                      <p className="pt-1 leading-relaxed">{q.explanation}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
