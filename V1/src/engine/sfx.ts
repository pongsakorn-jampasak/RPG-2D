import type { CombatEventFX } from '../types/game';

export const MUTE_STORAGE_KEY = 'radiant_spire_v1_muted';

export type SfxId =
  | 'hit'
  | 'crit'
  | 'reaction'
  | 'heal'
  | 'buff'
  | 'dodge'
  | 'ultimate'
  | 'victory'
  | 'defeat'
  | 'ui_click';

let sharedCtx: AudioContext | null = null;
let mutedFlag: boolean = readInitialMuted();

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage?.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getSfxMuted(): boolean {
  return mutedFlag;
}

export function setSfxMuted(muted: boolean): void {
  mutedFlag = muted;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    startOffset?: number;
    duration: number;
    gain: number;
  }
): void {
  const now = ctx.currentTime + (opts.startOffset ?? 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + opts.duration);
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(opts.gain, now + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

export function playSfx(id: SfxId): void {
  if (mutedFlag) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (id) {
    case 'ui_click':
      playTone(ctx, { freq: 620, endFreq: 420, type: 'triangle', duration: 0.055, gain: 0.08 });
      break;
    case 'hit':
      playTone(ctx, { freq: 210, endFreq: 72, type: 'sawtooth', duration: 0.11, gain: 0.14 });
      playTone(ctx, { freq: 130, endFreq: 55, type: 'square', duration: 0.09, gain: 0.1 });
      break;
    case 'crit':
      playTone(ctx, { freq: 260, endFreq: 85, type: 'sawtooth', duration: 0.14, gain: 0.16 });
      playTone(ctx, { freq: 880, endFreq: 1320, type: 'triangle', startOffset: 0.03, duration: 0.14, gain: 0.14 });
      break;
    case 'reaction':
      playTone(ctx, { freq: 392, endFreq: 587, type: 'triangle', startOffset: 0, duration: 0.12, gain: 0.14 });
      playTone(ctx, { freq: 587, endFreq: 880, type: 'triangle', startOffset: 0.06, duration: 0.14, gain: 0.15 });
      playTone(ctx, { freq: 784, endFreq: 1175, type: 'sine', startOffset: 0.11, duration: 0.18, gain: 0.14 });
      break;
    case 'heal':
      playTone(ctx, { freq: 523.25, type: 'sine', startOffset: 0, duration: 0.14, gain: 0.12 });
      playTone(ctx, { freq: 659.25, type: 'sine', startOffset: 0.07, duration: 0.16, gain: 0.12 });
      playTone(ctx, { freq: 783.99, type: 'sine', startOffset: 0.14, duration: 0.2, gain: 0.13 });
      break;
    case 'buff':
      playTone(ctx, { freq: 440, endFreq: 660, type: 'triangle', startOffset: 0, duration: 0.14, gain: 0.11 });
      playTone(ctx, { freq: 660, endFreq: 880, type: 'sine', startOffset: 0.08, duration: 0.16, gain: 0.11 });
      break;
    case 'dodge':
      playTone(ctx, { freq: 460, endFreq: 210, type: 'sine', duration: 0.12, gain: 0.1 });
      break;
    case 'ultimate':
      playTone(ctx, { freq: 180, endFreq: 540, type: 'sawtooth', startOffset: 0, duration: 0.2, gain: 0.15 });
      playTone(ctx, { freq: 523.25, type: 'triangle', startOffset: 0.14, duration: 0.24, gain: 0.16 });
      playTone(ctx, { freq: 783.99, type: 'triangle', startOffset: 0.18, duration: 0.28, gain: 0.15 });
      break;
    case 'victory':
      playTone(ctx, { freq: 523.25, type: 'triangle', startOffset: 0, duration: 0.12, gain: 0.13 });
      playTone(ctx, { freq: 659.25, type: 'triangle', startOffset: 0.11, duration: 0.12, gain: 0.13 });
      playTone(ctx, { freq: 783.99, type: 'triangle', startOffset: 0.22, duration: 0.14, gain: 0.14 });
      playTone(ctx, { freq: 1046.5, type: 'triangle', startOffset: 0.34, duration: 0.32, gain: 0.16 });
      break;
    case 'defeat':
      playTone(ctx, { freq: 392, type: 'triangle', startOffset: 0, duration: 0.18, gain: 0.13 });
      playTone(ctx, { freq: 349.23, type: 'triangle', startOffset: 0.17, duration: 0.18, gain: 0.13 });
      playTone(ctx, { freq: 293.66, type: 'sine', startOffset: 0.34, duration: 0.36, gain: 0.14 });
      break;
  }
}

export function mapCombatFxToSfx(fx: CombatEventFX): SfxId {
  switch (fx.kind) {
    case 'vaporize':
    case 'melt':
    case 'freeze':
    case 'overload':
    case 'electro_charged':
    case 'superconduct':
      return 'reaction';
    case 'crit':
      return 'crit';
    case 'heal':
      return 'heal';
    case 'buff':
    case 'summon':
      return 'buff';
    case 'dodge':
      return 'dodge';
    case 'sin_skill':
      return 'ultimate';
    case 'deaths_door':
    case 'death':
      return 'defeat';
    case 'riposte':
    case 'chaser':
    case 'trap':
    case 'poison':
    case 'bleed':
    case 'push':
    case 'hit':
    default:
      return 'hit';
  }
}

export function playCombatEventSfx(fx: CombatEventFX): void {
  playSfx(mapCombatFxToSfx(fx));
}

/* ==========================================================================
   Ambient Procedural Web Audio BGM (Town / Dungeon / Boss)
   ========================================================================== */
export const BGM_STORAGE_KEY = 'radiant_spire_v1_bgm';
export type BgmMood = 'town' | 'dungeon' | 'boss';

let bgmEnabledFlag: boolean = readInitialBgmEnabled();
let currentBgmMood: BgmMood = 'town';
let bgmIntervalId: number | null = null;
let bgmStep = 0;

function readInitialBgmEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage?.getItem(BGM_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getBgmEnabled(): boolean {
  return bgmEnabledFlag;
}

const BGM_PATTERNS: Record<BgmMood, { stepMs: number; bass: number[]; lead: number[]; wave: OscillatorType }> = {
  town: {
    stepMs: 520,
    bass: [146.83, 146.83, 110.0, 110.0, 123.47, 123.47, 98.0, 110.0],
    lead: [293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 392.0, 329.63],
    wave: 'sine',
  },
  dungeon: {
    stepMs: 460,
    bass: [110.0, 110.0, 103.83, 103.83, 98.0, 98.0, 82.41, 98.0],
    lead: [220.0, 261.63, 329.63, 261.63, 246.94, 220.0, 196.0, 220.0],
    wave: 'triangle',
  },
  boss: {
    stepMs: 280,
    bass: [92.5, 92.5, 110.0, 92.5, 87.31, 87.31, 103.83, 82.41],
    lead: [277.18, 329.63, 293.66, 220.0, 261.63, 311.13, 277.18, 207.65],
    wave: 'sawtooth',
  },
};

function stopBgmLoop(): void {
  if (bgmIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(bgmIntervalId);
  }
  bgmIntervalId = null;
}

function startBgmLoop(): void {
  if (typeof window === 'undefined') return;
  stopBgmLoop();
  if (!bgmEnabledFlag || mutedFlag) return;

  const pat = BGM_PATTERNS[currentBgmMood];
  bgmStep = 0;

  bgmIntervalId = window.setInterval(() => {
    if (!bgmEnabledFlag || mutedFlag) return;
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const idx = bgmStep % pat.lead.length;
    const bassFreq = pat.bass[idx];
    const leadFreq = pat.lead[idx];
    const dur = pat.stepMs / 1000;

    playTone(ctx, {
      freq: bassFreq,
      type: 'triangle',
      duration: dur * 0.9,
      gain: currentBgmMood === 'boss' ? 0.036 : 0.028,
    });
    if (bgmStep % 2 === 0 || currentBgmMood === 'boss') {
      playTone(ctx, {
        freq: leadFreq,
        type: pat.wave,
        startOffset: 0.02,
        duration: dur * 0.78,
        gain: currentBgmMood === 'boss' ? 0.026 : 0.022,
      });
    }
    bgmStep += 1;
  }, pat.stepMs);
}

export function setBgmEnabled(enabled: boolean): void {
  bgmEnabledFlag = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(BGM_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }
  if (enabled && !mutedFlag) {
    getAudioContext();
    startBgmLoop();
  } else {
    stopBgmLoop();
  }
}

export function setBgmMood(mood: BgmMood): void {
  if (currentBgmMood === mood && bgmIntervalId !== null) return;
  currentBgmMood = mood;
  if (bgmEnabledFlag && !mutedFlag) {
    startBgmLoop();
  }
}
