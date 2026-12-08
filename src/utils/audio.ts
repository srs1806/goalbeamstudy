/**
 * Soft startup chime for website launch animation.
 * Emits a gentle, futuristic, soothing acoustic ping (not harsh or loud).
 */
let sharedStartupAudioCtx: AudioContext | null = null;

export const playSoftStartupChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!sharedStartupAudioCtx || sharedStartupAudioCtx.state === 'closed') {
      sharedStartupAudioCtx = new AudioContextClass();
    }
    const ctx = sharedStartupAudioCtx;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Primary warm harmonic oscillator (Sine wave)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();

    osc1.type = 'sine';
    // Gentle rising notes (523.25 Hz -> 659.25 Hz: C5 to E5)
    osc1.frequency.setValueAtTime(523.25, now);
    osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.12);

    // Soft volume envelope - max 0.09 gain with smooth decay
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.09, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    // Secondary subtle crystal harmonic
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.5, now + 0.06); // C6 crystal overtone

    gain2.gain.setValueAtTime(0.001, now + 0.06);
    gain2.gain.linearRampToValueAtTime(0.035, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.7);

    osc2.start(now + 0.06);
    osc2.stop(now + 0.6);
  } catch (err) {
    // Audio context may not be allowed until user gesture on some browsers
    console.debug('Soft chime audio playback skipped:', err);
  }
};

const MODE_HARMONIC_PROFILES: Record<
  string,
  { notes: [number, number, number]; type: OscillatorType; peak: number; duration: number }
> = {
  // Dusk: deep twilight velvet fifth
  dark: { notes: [220.0, 329.63, 493.88], type: 'triangle', peak: 0.026, duration: 0.56 },
  // Pearl: luminous porcelain daylight bell
  light: { notes: [659.25, 987.77, 1318.51], type: 'sine', peak: 0.024, duration: 0.52 },
  // Amber: warm solar astrolabe major harmonic
  gold: { notes: [440.0, 554.37, 880.0], type: 'sine', peak: 0.026, duration: 0.58 },
  // Jade: resonant emerald botanical chime
  matrix: { notes: [392.0, 493.88, 783.99], type: 'triangle', peak: 0.024, duration: 0.55 },
  // Prism: crystalline ascending spectral triad
  cyberpunk: { notes: [523.25, 783.99, 1174.66], type: 'sine', peak: 0.025, duration: 0.62 },
};

let sharedModeAudioCtx: AudioContext | null = null;

export const playModeSwitchHarmonic = (mode: string) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!sharedModeAudioCtx || sharedModeAudioCtx.state === 'closed') {
      sharedModeAudioCtx = new AudioContextClass();
    }
    const ctx = sharedModeAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const profile = MODE_HARMONIC_PROFILES[mode] || MODE_HARMONIC_PROFILES.dark;
    const [f1, f2, f3] = profile.notes;
    const now = ctx.currentTime;

    // Fundamental glide voice
    const oscA = ctx.createOscillator();
    const gainA = ctx.createGain();
    oscA.type = profile.type;
    oscA.frequency.setValueAtTime(f1, now);
    oscA.frequency.exponentialRampToValueAtTime(f2, now + 0.24);
    gainA.gain.setValueAtTime(0.0008, now);
    gainA.gain.linearRampToValueAtTime(profile.peak, now + 0.045);
    gainA.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration);
    oscA.connect(gainA);
    gainA.connect(ctx.destination);
    oscA.start(now);
    oscA.stop(now + profile.duration + 0.03);

    // Subtle crystalline overtone bloom
    const oscB = ctx.createOscillator();
    const gainB = ctx.createGain();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(f3, now + 0.06);
    gainB.gain.setValueAtTime(0.0005, now + 0.06);
    gainB.gain.linearRampToValueAtTime(profile.peak * 0.45, now + 0.11);
    gainB.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration + 0.04);
    oscB.connect(gainB);
    gainB.connect(ctx.destination);
    oscB.start(now + 0.06);
    oscB.stop(now + profile.duration + 0.06);
  } catch {
    // Ignore blocked audio context
  }
};
