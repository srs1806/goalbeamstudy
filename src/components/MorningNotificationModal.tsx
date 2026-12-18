import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Calendar,
  BellRing,
  Target,
  AlertTriangle,
  Trees,
} from 'lucide-react';
import {
  MorningNotificationPayload,
  MorningSoundType,
} from '../utils/notifications';
import { NotificationOSPreviewStudio } from './NotificationOSPreviewStudio';
import {
  drawExamCountdownScene,
  getExamUrgencyTheme,
  waitForHandwritingFontsReady,
} from '../utils/examCountdownMood';

interface MorningNotificationModalProps {
  payload: MorningNotificationPayload | null;
  onClose: () => void;
  onStartNotification?: () => void | Promise<void>;
  onViewYourTarget?: () => void;
  onChangeSoundType?: (sound: MorningSoundType) => void;
}

export const MorningNotificationModal: React.FC<MorningNotificationModalProps> = ({
  payload,
  onClose,
  onStartNotification,
  onViewYourTarget,
}) => {
  const [isStarting, setIsStarting] = useState(false);
  const sceneCanvasRef = useRef<HTMLCanvasElement>(null);

  // Draw crisp mood scenery (Green Mountains vs Red Danger Mode) onto the modal backdrop canvas
  useEffect(() => {
    if (!payload || payload.previewMode === 'screens') return;
    let mounted = true;
    const drawScene = async () => {
      await waitForHandwritingFontsReady(450);
      if (!mounted) return;
      const canvas = sceneCanvasRef.current;
      if (!canvas) return;
      canvas.width = 760;
      canvas.height = 340;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawExamCountdownScene(ctx, 0, 0, 760, 340, payload.daysLeft, {
        firstPaperDate: payload.firstPaperDate,
        compact: false,
        pulsePhase: 0.72,
        cornerRadius: 18,
      });
    };
    void drawScene();
    return () => {
      mounted = false;
    };
  }, [payload]);

  if (!payload) return null;

  const isScreenPreview = payload.previewMode === 'screens';
  const moodTheme = getExamUrgencyTheme(payload.daysLeft);

  const handleConfirmStart = async () => {
    if (isStarting) return;
    setIsStarting(true);
    try {
      if (onStartNotification) {
        await onStartNotification();
      } else {
        onClose();
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleOpenTarget = () => {
    if (onViewYourTarget) {
      onViewYourTarget();
    } else {
      onClose();
    }
  };

  // Dedicated Zero-Scroll Screen Preview Modal with ONLY 2 options:
  // "Start Notification" and "No, I will think later"
  if (isScreenPreview) {
    return (
      <div className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-hidden animate-in fade-in duration-200">
        <div
          className={`relative w-full max-w-4xl h-[calc(100dvh-1rem)] sm:h-[calc(100dvh-2rem)] max-h-[760px] bg-[var(--bg-card)] border-2 ${moodTheme.cssBorderClass} rounded-2xl shadow-2xl overflow-hidden flex flex-col`}
        >
          {/* Compact Header */}
          <div
            className="px-4 py-2.5 border-b border-[var(--border-color)] flex items-center justify-between gap-2 shrink-0"
            style={{
              background: moodTheme.isDanger
                ? 'linear-gradient(90deg, rgba(220,38,38,0.28), rgba(153,27,27,0.16), rgba(30,41,59,0.25))'
                : moodTheme.isScenicGreen
                ? 'linear-gradient(90deg, rgba(16,185,129,0.26), rgba(5,150,105,0.16), rgba(14,116,144,0.22))'
                : 'linear-gradient(90deg, rgba(245,158,11,0.25), rgba(249,115,22,0.15), rgba(6,182,212,0.25))',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shadow shrink-0 text-white"
                style={{ backgroundColor: moodTheme.accentHex }}
              >
                {moodTheme.isDanger ? (
                  <AlertTriangle className="w-4 h-4 text-white" />
                ) : (
                  <Trees className="w-4 h-4 text-slate-950" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black text-[var(--text-primary)] truncate">
                  Exam Countdown Notification Preview
                </h2>
                <p className="text-[10px] text-[var(--text-secondary)] truncate">
                  Shows remaining exam days &amp; opens directly with &ldquo;View Your Target&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Viewport-Fitted Single Device Image / Video Body (Zero Scrolling) */}
          <div className="flex-1 min-h-0 p-2.5 sm:p-3.5 flex flex-col overflow-hidden">
            <NotificationOSPreviewStudio payload={payload} />
          </div>

          {/* Strictly ONLY Two Footer Options: Start Notification & No, I will think later */}
          <div className="px-4 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isStarting}
              onClick={handleConfirmStart}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 border border-emerald-400 disabled:opacity-60 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-md transition-colors text-center"
            >
              {isStarting ? 'Starting...' : 'Start Notification'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/75 hover:border-rose-400 text-rose-400 font-bold text-xs sm:text-sm cursor-pointer transition-colors text-center"
            >
              No, I will think later
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-xl bg-[var(--bg-card)] border-2 ${moodTheme.cssBorderClass} ${
          moodTheme.isDanger
            ? 'exam-danger-pulse'
            : moodTheme.isScenicGreen
            ? 'exam-scenic-shimmer'
            : ''
        } rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col`}
      >
        {/* Top Mood Header */}
        <div
          className="relative px-4 sm:px-5 py-3.5 border-b border-[var(--border-color)] flex items-center justify-between shrink-0"
          style={{
            background: moodTheme.isDanger
              ? 'linear-gradient(90deg, rgba(185,28,28,0.42), rgba(127,29,29,0.28))'
              : moodTheme.isScenicGreen
              ? 'linear-gradient(90deg, rgba(5,150,105,0.34), rgba(16,185,129,0.22))'
              : 'linear-gradient(90deg, rgba(14,116,144,0.32), rgba(217,119,6,0.20))',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shrink-0"
              style={{ backgroundColor: moodTheme.accentHex }}
            >
              {moodTheme.isDanger ? (
                <AlertTriangle className="w-5 h-5 text-white" />
              ) : (
                <Trees className="w-5 h-5 text-slate-950" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="text-[11px] font-black uppercase tracking-wider"
                  style={{ color: moodTheme.isDanger ? '#fca5a5' : moodTheme.borderHex }}
                >
                  {moodTheme.badgeText}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-[var(--text-primary)] truncate">
                Board Exam Countdown — {payload.studentName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Notification Modal"
              className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/80 hover:border-rose-400 text-rose-400 hover:text-rose-300 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Visual: Handwritten Days Remaining Scene (Green Scenery vs Red Danger Mode) */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-w-0">
          <div className="relative rounded-2xl overflow-hidden shadow-xl keep-dark-surface">
            <canvas
              ref={sceneCanvasRef}
              className="w-full h-auto block rounded-2xl"
              aria-label={moodTheme.headlineLabel}
            />
            {/* Accessible DOM text mirror for screen readers without duplicating visuals */}
            <span className="sr-only">
              {moodTheme.headlineLabel} — {moodTheme.subLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Calendar className="w-3.5 h-3.5" style={{ color: moodTheme.accentHex }} />
              <span>1st Board Paper: {payload.firstPaperDate || 'Upcoming CBSE Exam'}</span>
            </span>
            <span className="font-handwriting-note text-base font-bold text-[var(--text-primary)]">
              {moodTheme.subLabel}
            </span>
          </div>

          {/* Default Device Sound Info */}
          <div className="pt-3 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <BellRing className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Notification Sound:</span>
            </span>
            <span className="text-[11px] font-semibold text-emerald-400">
              Default Device Sound
            </span>
          </div>
        </div>

        {/* Single Action Footer: ONLY View Your Target */}
        <div className="p-3.5 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={handleOpenTarget}
            className={`w-full py-3 px-5 rounded-xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all hover:brightness-110 ${
              moodTheme.isDanger
                ? 'bg-gradient-to-r from-red-600 to-rose-600 border border-red-300 text-white'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500 border border-emerald-300 text-slate-950'
            }`}
          >
            <Target className="w-4 h-4 shrink-0" />
            <span>View Your Target</span>
          </button>
        </div>
      </div>
    </div>
  );
};
