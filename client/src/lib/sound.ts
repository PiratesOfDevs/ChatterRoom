/**
 * Subtle synthesized message sounds (#26), built on the Web Audio API.
 *
 * No audio assets are shipped and no files are fetched: each chime is a
 * short sine tone with a soft gain envelope, generated on the fly. Sounds
 * are silent no-ops when the user has muted them, when Web Audio is
 * unavailable, or outside a browser — a sound must never break sending or
 * receiving a message.
 */

export type MessageSoundKind = 'sent' | 'received';

/** localStorage key holding the user's sound on/off preference. */
export const SOUND_PREFERENCE_KEY = 'chatterroom:sound-enabled';

/** Chime pitch per sound kind (Hz). Sent and received are intentionally distinct. */
export const MESSAGE_SOUND_FREQUENCIES: Record<MessageSoundKind, number> = {
  sent: 784,
  received: 1175,
};

/** How long, in seconds, a chime rings before the envelope fades it out. */
export const CHIME_DURATION_SECONDS = 0.18;

/** Peak gain of a chime — deliberately quiet. */
export const CHIME_PEAK_GAIN = 0.16;

interface AudioParamLike {
  setValueAtTime(value: number, startTime: number): void;
  exponentialRampToValueAtTime(value: number, endTime: number): void;
}

interface OscillatorLike {
  type: string;
  frequency: AudioParamLike;
  connect(destination: object): void;
  start(when?: number): void;
  stop(when?: number): void;
}

interface GainLike {
  gain: AudioParamLike;
  connect(destination: object): void;
}

/** The slice of `AudioContext` a chime needs; injectable so tests can fake it. */
export interface SoundAudioContextLike {
  currentTime: number;
  destination: object;
  state?: string;
  resume?: () => Promise<void>;
  createOscillator(): OscillatorLike;
  createGain(): GainLike;
}

/** The slice of `Storage` the preference helpers need. */
export interface SoundPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const browserStorage = (): SoundPreferenceStorage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

/**
 * Load the user's sound preference. Defaults to enabled when nothing has
 * been stored (or storage is unavailable): sounds start on, and the header
 * toggle is how a user turns them off.
 */
export const loadSoundEnabled = (storage: SoundPreferenceStorage | null = browserStorage()): boolean => {
  try {
    return storage?.getItem(SOUND_PREFERENCE_KEY) !== 'false';
  } catch {
    return true;
  }
};

/** Persist the user's sound preference. Best-effort: unavailable storage never throws. */
export const saveSoundEnabled = (
  enabled: boolean,
  storage: SoundPreferenceStorage | null = browserStorage(),
): void => {
  try {
    storage?.setItem(SOUND_PREFERENCE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Preference persistence is best-effort; the in-memory toggle still works.
  }
};

/**
 * Play one chime on the given audio context: a sine tone at the kind's
 * frequency, fading out over {@link CHIME_DURATION_SECONDS}.
 */
export const playChime = (context: SoundAudioContextLike, kind: MessageSoundKind): void => {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime;

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(MESSAGE_SOUND_FREQUENCIES[kind], start);
  gain.gain.setValueAtTime(CHIME_PEAK_GAIN, start);
  // Exponential ramps cannot target 0, hence the near-silent floor.
  gain.gain.exponentialRampToValueAtTime(0.001, start + CHIME_DURATION_SECONDS);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + CHIME_DURATION_SECONDS);
};

let sharedContext: SoundAudioContextLike | null = null;

const createBrowserContext = (): SoundAudioContextLike | null => {
  const ctor = globalThis.AudioContext
    ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!ctor) return null;
  return new ctor() as unknown as SoundAudioContextLike;
};

export interface PlayMessageSoundOptions {
  /** Override the stored preference (defaults to the user's saved choice). */
  enabled?: boolean;
  /** Inject an audio context (used by tests); defaults to a shared browser one. */
  context?: SoundAudioContextLike;
}

/**
 * Play the sent/received chime, honouring the user's preference.
 *
 * @returns `true` if a chime was scheduled, `false` if sound is muted or
 * Web Audio is unavailable (including before the first user gesture leaves
 * a new context suspended — the resume attempt then simply no-ops).
 */
export const playMessageSound = (kind: MessageSoundKind, options: PlayMessageSoundOptions = {}): boolean => {
  const enabled = options.enabled ?? loadSoundEnabled();
  if (!enabled) return false;

  try {
    const context = options.context ?? (sharedContext ??= createBrowserContext());
    if (!context) return false;
    if (context.state === 'suspended') {
      void context.resume?.();
    }
    playChime(context, kind);
    return true;
  } catch {
    return false;
  }
};
