import type { StopStatus } from '../types';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playAlertSound(status: StopStatus): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (status === 'out') {
    // Crisp descending double chime for stop-list alert
    playTone(ctx, 740, 0, 0.14, 0.14);
    playTone(ctx, 523.25, 0.12, 0.22, 0.14);
  } else if (status === 'low') {
    // Warm double ping for low portions
    playTone(ctx, 587.33, 0, 0.11, 0.11);
    playTone(ctx, 783.99, 0.1, 0.16, 0.11);
  } else {
    // Uplifting two-note chime when dish returns to menu
    playTone(ctx, 523.25, 0, 0.1, 0.1);
    playTone(ctx, 659.25, 0.09, 0.18, 0.11);
  }
}
