import React, { useEffect, useRef, useState } from 'react';
import {
  Smartphone,
  Tablet,
  Monitor,
  Play,
  Pause,
  RotateCcw,
  VolumeX,
} from 'lucide-react';
import { MorningNotificationPayload } from '../utils/notifications';
import {
  NotificationActionScenario,
  NotificationPreviewCopy,
  NotificationPreviewDevice,
  buildDefaultPreviewCopy,
  renderMobileNotificationScreen,
  renderTabletNotificationScreen,
  renderPCNotificationScreen,
} from '../utils/notificationOSMedia';

interface NotificationOSPreviewStudioProps {
  payload: MorningNotificationPayload;
}

const getPhaseLabel = (
  progress: number,
  device: NotificationPreviewDevice,
  scenario: NotificationActionScenario
): string => {
  if (scenario === 'mark_done') {
    if (progress < 0.45) return 'Moving to "✅ Mark Done" inside device alert...';
    if (progress < 0.65) return 'Tapping "✅ Mark Done" directly on notification...';
    return 'Stage completed & synced without opening website ✓';
  }
  if (scenario === 'open_target') {
    if (progress < 0.45) return 'Moving to "🎯 View Target" inside device alert...';
    if (progress < 0.65) return 'Tapping "🎯 View Target" on notification...';
    return 'Jumps directly to today’s study chapter ✓';
  }
  if (progress < 0.22) {
    return device === 'mobile'
      ? 'Normal Mobile Screen (Website closed)'
      : device === 'tablet'
      ? 'Normal Tablet Screen (Website closed)'
      : 'Normal Desktop Screen (Browser closed)';
  }
  if (progress < 0.65) {
    return device === 'mobile'
      ? 'Pulling down phone notification bar...'
      : device === 'tablet'
      ? 'Opening tablet notification drawer...'
      : 'Opening desktop notification tray...';
  }
  return 'GOALBEAM daily target in device notification bar ✓';
};

export const NotificationOSPreviewStudio: React.FC<NotificationOSPreviewStudioProps> = ({
  payload,
}) => {
  const [device, setDevice] = useState<NotificationPreviewDevice>(() => {
    if (typeof window === 'undefined') return 'pc';
    if (window.innerWidth >= 1024) return 'pc';
    if (window.innerWidth >= 640) return 'tablet';
    return 'mobile';
  });

  const [scenario, setScenario] = useState<NotificationActionScenario>('arrive');
  const [copy, setCopy] = useState<NotificationPreviewCopy>(() => buildDefaultPreviewCopy(payload));
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<number>(0);

  // Fetch personalized OS copy for the video frames (silent — zero audio)
  useEffect(() => {
    let active = true;
    setCopy(buildDefaultPreviewCopy(payload));
    progressRef.current = 0;
    setProgress(0);
    setIsPlaying(true);

    const fetchPersonalizedCopy = async () => {
      try {
        const top = payload.sectionTargets?.[0] || null;
        const res = await fetch('/api/notification-preview/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName: payload.studentName,
            reminderTime: payload.reminderTime,
            daysLeft: payload.daysLeft,
            streakCount: payload.streakCount,
            dailyStageGoal: payload.dailyStageGoal,
            overallPercent: payload.overallPercent,
            topTarget: top
              ? {
                  subjectName: top.subjectName,
                  sectionName: top.sectionName,
                  chapterPrefix: top.chapterPrefix,
                  chapterNo: top.chapterNo,
                  chapterName: top.chapterName,
                  nextStageLabel: top.nextStageLabel,
                  hexPrimary: top.hexPrimary,
                }
              : null,
          }),
        });
        const data = await res.json();
        if (active && data?.success && data.copy) {
          setCopy(data.copy);
        }
      } catch {
        // Default copy already loaded cleanly
      }
    };

    fetchPersonalizedCopy();
    return () => {
      active = false;
    };
  }, [payload]);

  const handleSelectDevice = (nextDevice: NotificationPreviewDevice) => {
    setDevice(nextDevice);
    progressRef.current = 0;
    setProgress(0);
    setIsPlaying(true);
  };

  const handleSelectScenario = (nextScenario: NotificationActionScenario) => {
    setScenario(nextScenario);
    progressRef.current = 0;
    setProgress(0);
    setIsPlaying(true);
  };

  // Silent video animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderFrame = (p: number) => {
      if (device === 'mobile') {
        renderMobileNotificationScreen(canvas, payload, copy, p, scenario);
      } else if (device === 'tablet') {
        renderTabletNotificationScreen(canvas, payload, copy, p, scenario);
      } else {
        renderPCNotificationScreen(canvas, payload, copy, p, scenario);
      }
    };

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(80, now - lastTs);
      lastTs = now;

      if (isPlaying) {
        progressRef.current += dt / 5600;
        if (progressRef.current > 1.15) {
          progressRef.current = 0;
        }
      }
      const clamped = Math.min(1, progressRef.current);
      renderFrame(clamped);
      setProgress(clamped);
      rafId = requestAnimationFrame(step);
    };

    renderFrame(Math.min(1, progressRef.current));
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, device, scenario, payload, copy]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Device & Scenario Option Controls */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
        {/* Device Selector: Mobile / Tablet / Desktop */}
        <div className="inline-flex flex-wrap max-w-full items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
          <button
            type="button"
            onClick={() => handleSelectDevice('mobile')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              device === 'mobile'
                ? 'bg-[var(--accent-primary)] border-blue-400 text-[var(--text-inverse)] shadow-sm'
                : 'border-blue-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Mobile</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectDevice('tablet')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              device === 'tablet'
                ? 'bg-[var(--accent-primary)] border-blue-400 text-[var(--text-inverse)] shadow-sm'
                : 'border-blue-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Tablet className="w-3.5 h-3.5 shrink-0" />
            <span>Tablet</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectDevice('pc')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              device === 'pc'
                ? 'bg-[var(--accent-primary)] border-blue-400 text-[var(--text-inverse)] shadow-sm'
                : 'border-blue-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            <span>Desktop</span>
          </button>
        </div>

        {/* Action Scenario Selector: What you can do with the notification */}
        <div className="inline-flex flex-wrap max-w-full items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
          <button
            type="button"
            onClick={() => handleSelectScenario('arrive')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              scenario === 'arrive'
                ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold'
                : 'border-emerald-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            How It Arrives
          </button>
          <button
            type="button"
            onClick={() => handleSelectScenario('mark_done')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              scenario === 'mark_done'
                ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold'
                : 'border-emerald-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tap Mark Done
          </button>
          <button
            type="button"
            onClick={() => handleSelectScenario('open_target')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              scenario === 'open_target'
                ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold'
                : 'border-emerald-500/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tap View Target
          </button>
        </div>
      </div>

      {/* Silent Video Container */}
      <div className="keep-dark-surface flex-1 min-h-0 rounded-xl bg-slate-950 border border-[var(--border-color)] p-2 flex items-center justify-center overflow-hidden relative">
        <canvas
          ref={canvasRef}
          className={`max-h-full max-w-full rounded-lg object-contain shadow-xl ${
            device === 'pc'
              ? 'aspect-video'
              : device === 'tablet'
              ? 'aspect-[44/31]'
              : 'aspect-[9/16]'
          }`}
        />
        <span className="absolute top-2.5 right-3 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
          <VolumeX className="w-3 h-3" />
          <span>Video Only (No Audio)</span>
        </span>
      </div>

      {/* Compact Video Playback & Phase Bar */}
      <div className="shrink-0 flex flex-wrap items-center gap-2.5 px-1">
        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-[11px] font-bold text-[var(--text-primary)] flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
        >
          {isPlaying ? <Pause className="w-3 h-3 text-blue-400" /> : <Play className="w-3 h-3 text-blue-400" />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            progressRef.current = 0;
            setProgress(0);
            setIsPlaying(true);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/75 hover:border-rose-400 text-[11px] font-bold text-rose-400 flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
          title="Replay animation"
          aria-label="Replay animation"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-cyan-300 truncate">
            {getPhaseLabel(progress, device, scenario)}
          </span>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-75"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
