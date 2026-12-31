/**
 * A short stereo test sound for the Voice panel (ADR-0218). It plays in its own audio context, so it
 * never reaches the microphone track or the proximity service, and it works in voice or out of it.
 * A soft tone moves from the left ear to the right over 2 s. If the headphones are in mono, it stays
 * in the middle.
 */

/** The parts of the Web Audio API the test uses. Tests pass a fake. */
export interface TestAudioContext {
  readonly currentTime: number;
  readonly destination: unknown;
  createOscillator(): {
    type: string;
    frequency: { value: number };
    connect(target: unknown): unknown;
    start(when?: number): void;
    stop(when?: number): void;
    onended: (() => void) | null;
  };
  createGain(): {
    gain: { setValueAtTime(value: number, at: number): unknown; linearRampToValueAtTime(value: number, at: number): unknown };
    connect(target: unknown): unknown;
  };
  createStereoPanner(): {
    pan: { setValueAtTime(value: number, at: number): unknown; linearRampToValueAtTime(value: number, at: number): unknown };
    connect(target: unknown): unknown;
  };
  close(): Promise<void>;
}

/** How long the sound lasts, in seconds. */
export const TEST_SOUND_SECONDS = 2;
/** The loudest the sound gets: a modest level, well below a voice. */
export const TEST_SOUND_PEAK = 0.12;
/** The tone, a soft C. */
export const TEST_SOUND_HZ = 523.25;
const FADE_SECONDS = 0.2;

export interface TestSound {
  /** Settles when the sound ends or stops. */
  done: Promise<void>;
  stop(): void;
}

function browserContext(): TestAudioContext {
  return new AudioContext() as unknown as TestAudioContext;
}

/**
 * Plays the test sound. Call it inside a click, because browsers start audio only after a gesture.
 * Throws when the browser has no Web Audio.
 */
export function playHeadphoneTest(createContext: () => TestAudioContext = browserContext): TestSound {
  const context = createContext();
  const start = context.currentTime + 0.05;
  const end = start + TEST_SOUND_SECONDS;
  const tone = context.createOscillator();
  tone.type = "triangle";
  tone.frequency.value = TEST_SOUND_HZ;
  const gain = context.createGain();
  // A gentle fade in and out, so the sound never clicks.
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(TEST_SOUND_PEAK, start + FADE_SECONDS);
  gain.gain.setValueAtTime(TEST_SOUND_PEAK, end - FADE_SECONDS);
  gain.gain.linearRampToValueAtTime(0, end);
  const panner = context.createStereoPanner();
  panner.pan.setValueAtTime(-1, start);
  panner.pan.linearRampToValueAtTime(1, end);
  tone.connect(gain);
  gain.connect(panner);
  panner.connect(context.destination);
  let finish: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(fallback);
    void context.close().catch(() => undefined);
    finish();
  };
  tone.onended = close;
  tone.start(start);
  tone.stop(end);
  // A browser with no audio output may hold the context suspended and never end the tone.
  const fallback = setTimeout(close, (TEST_SOUND_SECONDS + 0.5) * 1000);
  return {
    done,
    stop() {
      try {
        tone.stop();
      } catch {
        // A tone that already ended throws on a second stop.
      }
      close();
    },
  };
}

/** The stored dismissal of the wired headphones tip. It stays in this browser only. */
export const HEADPHONES_TIP_KEY = "event-storming.headphones-tip-hidden";

export function headphonesTipHidden(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(HEADPHONES_TIP_KEY) === "1";
  } catch {
    return false;
  }
}

export function hideHeadphonesTip(): void {
  try {
    window.localStorage.setItem(HEADPHONES_TIP_KEY, "1");
  } catch {
    // A denied store hides the tip for this page only.
  }
}
