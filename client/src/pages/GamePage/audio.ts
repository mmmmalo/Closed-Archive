export type GameSoundKind = 'clue' | 'lock' | 'solve' | 'wrong' | 'unlock';

const MUTE_STORAGE_KEY = 'sealed_audio_muted';

type AudioContextCtor = new () => AudioContext;

interface AudioContextWindow extends Window {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

interface ToneSpec {
  type: OscillatorType;
  fromHz: number;
  toHz: number;
  /** 相对音效起点的延迟（秒） */
  offset: number;
  /** 单音持续时长（秒） */
  duration: number;
  /** 峰值增益（≤ 0.18） */
  peak: number;
  vibratoHz?: number;
  vibratoDepth?: number;
}

let context: AudioContext | null = null;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win: AudioContextWindow = window;
  const ctor: AudioContextCtor | undefined =
    win.AudioContext ?? win.webkitAudioContext;
  return typeof ctor === 'function' ? ctor : null;
}

function ensureContext(): AudioContext | null {
  if (context) return context;
  const ctor: AudioContextCtor | null = getAudioContextCtor();
  if (!ctor) return null;
  try {
    context = new ctor();
  } catch {
    context = null;
  }
  return context;
}

export function isAudioMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAudioMuted(muted: boolean): void {
  try {
    if (muted) {
      window.localStorage.setItem(MUTE_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(MUTE_STORAGE_KEY);
    }
  } catch {
    // 存储不可用时忽略，仅影响持久化
  }
}

function scheduleTone(
  ctx: AudioContext,
  spec: ToneSpec,
  baseTime: number,
): void {
  const osc: OscillatorNode = ctx.createOscillator();
  const gain: GainNode = ctx.createGain();
  const start: number = baseTime + spec.offset;
  const end: number = start + spec.duration;
  const attack: number = Math.min(spec.duration * 0.2, 0.012);

  osc.type = spec.type;
  osc.frequency.setValueAtTime(Math.max(spec.fromHz, 1), start);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(spec.toHz, 1),
    end,
  );

  if (spec.vibratoHz && spec.vibratoDepth) {
    const lfo: OscillatorNode = ctx.createOscillator();
    const lfoGain: GainNode = ctx.createGain();
    lfo.frequency.setValueAtTime(spec.vibratoHz, start);
    lfoGain.gain.setValueAtTime(spec.vibratoDepth, start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(start);
    lfo.stop(end);
  }

  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(spec.peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.02);
  osc.onended = (): void => {
    osc.disconnect();
    gain.disconnect();
  };
}

const SOUND_SPECS: Record<GameSoundKind, ToneSpec[]> = {
  // 发现线索：清脆上行双音 880 → 1320Hz，triangle，约 0.12s
  clue: [
    { type: 'triangle', fromHz: 880, toHz: 880, offset: 0, duration: 0.06, peak: 0.13 },
    { type: 'triangle', fromHz: 1320, toHz: 1320, offset: 0.06, duration: 0.06, peak: 0.14 },
  ],
  // 锁定推理节点：220Hz 方波短击 + 低频衬底，约 0.1s
  lock: [
    { type: 'square', fromHz: 220, toHz: 220, offset: 0, duration: 0.1, peak: 0.14 },
    { type: 'sine', fromHz: 110, toHz: 110, offset: 0, duration: 0.1, peak: 0.1 },
  ],
  // 结案：庄重上行三音琶音 523 → 659 → 784Hz，sine，共 0.4s
  solve: [
    { type: 'sine', fromHz: 523.25, toHz: 523.25, offset: 0, duration: 0.13, peak: 0.14 },
    { type: 'sine', fromHz: 659.25, toHz: 659.25, offset: 0.135, duration: 0.13, peak: 0.14 },
    { type: 'sine', fromHz: 783.99, toHz: 783.99, offset: 0.27, duration: 0.13, peak: 0.15 },
  ],
  // 误判：低沉 buzz，160Hz 锯齿，0.18s，音量略低
  wrong: [
    { type: 'sawtooth', fromHz: 160, toHz: 150, offset: 0, duration: 0.18, peak: 0.09 },
  ],
  // 终局解锁：440 → 880Hz 长音上行，sine + 轻微颤音，0.6s
  unlock: [
    {
      type: 'sine',
      fromHz: 440,
      toHz: 880,
      offset: 0,
      duration: 0.6,
      peak: 0.16,
      vibratoHz: 6,
      vibratoDepth: 6,
    },
  ],
};

export function playGameSound(kind: GameSoundKind): void {
  if (isAudioMuted()) return;
  const ctx: AudioContext | null = ensureContext();
  if (!ctx) return;
  const specs: ToneSpec[] = SOUND_SPECS[kind];
  if (!specs) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const baseTime: number = ctx.currentTime + 0.005;
    specs.forEach((spec: ToneSpec): void => {
      scheduleTone(ctx, spec, baseTime);
    });
  } catch {
    // 音频不可用时静默跳过，不影响游戏流程
  }
}

export const gameAudio = {
  play: playGameSound,
  isMuted: isAudioMuted,
  setMuted: setAudioMuted,
};
