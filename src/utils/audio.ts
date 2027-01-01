let sharedUiAudioCtx: AudioContext | null = null;

function getSharedUiAudioContext(): AudioContext | null {
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!sharedUiAudioCtx || sharedUiAudioCtx.state === 'closed') {
    sharedUiAudioCtx = new AudioContextClass();
  }
  if (sharedUiAudioCtx.state === 'suspended') {
    sharedUiAudioCtx.resume().catch(() => {});
  }
  return sharedUiAudioCtx;
}

interface ToneParams {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  rampDuration?: number;
  startTime: number;
  attack: number;
  peak: number;
  duration: number;
  stopOffset: number;
  initialGain: number;
}

function scheduleTone(ctx: AudioContext, params: ToneParams): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = params.type;
  osc.frequency.setValueAtTime(params.startFreq, params.startTime);
  if (params.endFreq !== undefined && params.rampDuration !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(params.endFreq, params.startTime + params.rampDuration);
  }
  gain.gain.setValueAtTime(params.initialGain, params.startTime);
  gain.gain.linearRampToValueAtTime(params.peak, params.startTime + params.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, params.startTime + params.duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(params.startTime);
  osc.stop(params.startTime + params.duration + params.stopOffset);
}

/**
 * Soft chime for live app-update notifications (never played during the logo entrance video).
 */
export const playSoftStartupChime = () => {
  try {
    const ctx = getSharedUiAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    scheduleTone(ctx, {
      type: 'sine',
      startFreq: 523.25,
      endFreq: 659.25,
      rampDuration: 0.12,
      startTime: now,
      attack: 0.05,
      peak: 0.09,
      duration: 0.65,
      stopOffset: 0.05,
      initialGain: 0.001,
    });

    scheduleTone(ctx, {
      type: 'sine',
      startFreq: 1046.5,
      startTime: now + 0.06,
      attack: 0.04,
      peak: 0.035,
      duration: 0.49,
      stopOffset: 0.05,
      initialGain: 0.001,
    });
  } catch (err) {
    console.debug('Soft chime audio playback skipped:', err);
  }
};

const MODE_HARMONIC_PROFILES: Record<
  string,
  { notes: [number, number, number]; type: OscillatorType; peak: number; duration: number }
> = {
  // Dark mode: deep twilight fifth
  dark: { notes: [220.0, 329.63, 493.88], type: 'triangle', peak: 0.026, duration: 0.56 },
  // Light mode: luminous daylight bell
  light: { notes: [659.25, 987.77, 1318.51], type: 'sine', peak: 0.024, duration: 0.52 },
};

export const playModeSwitchHarmonic = (mode: string) => {
  try {
    const ctx = getSharedUiAudioContext();
    if (!ctx) return;
    const profile = MODE_HARMONIC_PROFILES[mode] || MODE_HARMONIC_PROFILES.dark;
    const [f1, f2, f3] = profile.notes;
    const now = ctx.currentTime;

    scheduleTone(ctx, {
      type: profile.type,
      startFreq: f1,
      endFreq: f2,
      rampDuration: 0.24,
      startTime: now,
      attack: 0.045,
      peak: profile.peak,
      duration: profile.duration,
      stopOffset: 0.03,
      initialGain: 0.0008,
    });

    scheduleTone(ctx, {
      type: 'sine',
      startFreq: f3,
      startTime: now + 0.06,
      attack: 0.05,
      peak: profile.peak * 0.45,
      duration: profile.duration - 0.02,
      stopOffset: 0.06,
      initialGain: 0.0005,
    });
  } catch {
    // Ignore blocked audio context
  }
};
