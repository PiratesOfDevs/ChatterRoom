import { describe, expect, it, vi } from 'vitest';
import {
  CHIME_DURATION_SECONDS,
  CHIME_PEAK_GAIN,
  MESSAGE_SOUND_FREQUENCIES,
  SOUND_PREFERENCE_KEY,
  loadSoundEnabled,
  playChime,
  playMessageSound,
  saveSoundEnabled,
  type SoundAudioContextLike,
  type SoundPreferenceStorage,
} from '../src/lib/sound';

class FakeParam {
  sets: Array<[number, number]> = [];
  ramps: Array<[number, number]> = [];

  setValueAtTime(value: number, time: number): void {
    this.sets.push([value, time]);
  }

  exponentialRampToValueAtTime(value: number, time: number): void {
    this.ramps.push([value, time]);
  }
}

class FakeOscillator {
  type = '';
  frequency = new FakeParam();
  connectedTo: object | null = null;
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  connect(destination: object): void {
    this.connectedTo = destination;
  }

  start(when?: number): void {
    this.startedAt = when ?? null;
  }

  stop(when?: number): void {
    this.stoppedAt = when ?? null;
  }
}

class FakeGain {
  gain = new FakeParam();
  connectedTo: object | null = null;

  connect(destination: object): void {
    this.connectedTo = destination;
  }
}

class FakeAudioContext implements SoundAudioContextLike {
  currentTime = 10;
  destination = { id: 'destination' };
  state = 'running';
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  resume = vi.fn(async () => undefined);

  createOscillator(): FakeOscillator {
    const oscillator = new FakeOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  createGain(): FakeGain {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }
}

const makeStorage = (initial: Record<string, string> = {}): SoundPreferenceStorage => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
};

describe('playChime (#26)', () => {
  it('plays a soft sine chime at the kind frequency and fades it out', () => {
    const context = new FakeAudioContext();

    playChime(context, 'sent');

    expect(context.oscillators).toHaveLength(1);
    expect(context.gains).toHaveLength(1);
    const [oscillator] = context.oscillators;
    const [gain] = context.gains;
    expect(oscillator.type).toBe('sine');
    expect(oscillator.frequency.sets).toEqual([[MESSAGE_SOUND_FREQUENCIES.sent, 10]]);
    expect(gain.gain.sets).toEqual([[CHIME_PEAK_GAIN, 10]]);
    expect(gain.gain.ramps).toEqual([[0.001, 10 + CHIME_DURATION_SECONDS]]);
    expect(oscillator.connectedTo).toBe(gain);
    expect(gain.connectedTo).toBe(context.destination);
    expect(oscillator.startedAt).toBe(10);
    expect(oscillator.stoppedAt).toBe(10 + CHIME_DURATION_SECONDS);
  });

  it('uses a different pitch for received than for sent messages', () => {
    const context = new FakeAudioContext();

    playChime(context, 'received');

    expect(MESSAGE_SOUND_FREQUENCIES.received).not.toBe(MESSAGE_SOUND_FREQUENCIES.sent);
    expect(context.oscillators[0].frequency.sets).toEqual([[MESSAGE_SOUND_FREQUENCIES.received, 10]]);
  });
});

describe('playMessageSound (#26)', () => {
  it('schedules nothing when sound is muted', () => {
    const context = new FakeAudioContext();

    expect(playMessageSound('received', { enabled: false, context })).toBe(false);
    expect(context.oscillators).toHaveLength(0);
  });

  it('plays through an injected context when enabled', () => {
    const context = new FakeAudioContext();

    expect(playMessageSound('sent', { enabled: true, context })).toBe(true);
    expect(context.oscillators).toHaveLength(1);
  });

  it('resumes a suspended context instead of dropping the chime', () => {
    const context = new FakeAudioContext();
    context.state = 'suspended';

    expect(playMessageSound('received', { enabled: true, context })).toBe(true);
    expect(context.resume).toHaveBeenCalledTimes(1);
    expect(context.oscillators).toHaveLength(1);
  });

  it('is a silent no-op where Web Audio is unavailable (Node test env)', () => {
    expect(playMessageSound('sent', { enabled: true })).toBe(false);
  });
});

describe('sound preference (#26)', () => {
  it('defaults to enabled when nothing is stored', () => {
    expect(loadSoundEnabled(makeStorage())).toBe(true);
  });

  it('round-trips the toggle through storage', () => {
    const storage = makeStorage();

    saveSoundEnabled(false, storage);
    expect(loadSoundEnabled(storage)).toBe(false);

    saveSoundEnabled(true, storage);
    expect(loadSoundEnabled(storage)).toBe(true);
  });

  it('writes the documented storage key', () => {
    const storage = makeStorage();

    saveSoundEnabled(false, storage);

    expect(storage.getItem(SOUND_PREFERENCE_KEY)).toBe('false');
  });

  it('treats unrecognised stored values as the enabled default', () => {
    expect(loadSoundEnabled(makeStorage({ [SOUND_PREFERENCE_KEY]: 'garbage' }))).toBe(true);
  });

  it('never throws when storage is unavailable or throws', () => {
    const throwing: SoundPreferenceStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };

    expect(() => saveSoundEnabled(false, throwing)).not.toThrow();
    expect(loadSoundEnabled(throwing)).toBe(true);
    expect(loadSoundEnabled(null)).toBe(true);
  });
});
