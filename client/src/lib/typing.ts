export const TYPING_THROTTLE_MS = 2_000;
export const TYPING_IDLE_TIMEOUT_MS = 3_000;
export const REMOTE_TYPING_TIMEOUT_MS = 3_000;

export interface TypingControllerOptions {
  throttleMs?: number;
  idleTimeoutMs?: number;
  now?: () => number;
}

export interface TypingController {
  /** Record local input activity; emits `true` at most once per throttle window and schedules idle clear. */
  notifyActivity: () => void;
  /** Immediately clear active typing state (e.g. on send, empty input, or disable) and emit `false` if active. */
  stop: () => void;
  /** Cancel pending timers without emitting (for cleanup on unmount). */
  dispose: () => void;
  /** Whether the local user is currently marked as typing. */
  isActive: () => boolean;
}

/**
 * Creates a throttled local typing state controller.
 * Emits `true` at most once every `throttleMs` (default 2s) while typing,
 * and automatically emits `false` after `idleTimeoutMs` (default 3s) of inactivity or when `stop()` is called.
 */
export const createTypingController = (
  onTypingChange: (isTyping: boolean) => void,
  options: TypingControllerOptions = {},
): TypingController => {
  const throttleMs = options.throttleMs ?? TYPING_THROTTLE_MS;
  const idleTimeoutMs = options.idleTimeoutMs ?? TYPING_IDLE_TIMEOUT_MS;
  const getNow = options.now ?? (() => Date.now());

  let active = false;
  let lastEmitAt = -Infinity;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;

  const clearIdleTimer = () => {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const stop = () => {
    clearIdleTimer();
    if (active) {
      active = false;
      lastEmitAt = -Infinity;
      onTypingChange(false);
    }
  };

  const notifyActivity = () => {
    clearIdleTimer();
    idleTimer = setTimeout(stop, idleTimeoutMs);

    const currentTime = getNow();
    if (!active || currentTime - lastEmitAt >= throttleMs) {
      active = true;
      lastEmitAt = currentTime;
      onTypingChange(true);
    }
  };

  const dispose = () => {
    clearIdleTimer();
    active = false;
    lastEmitAt = -Infinity;
  };

  const isActive = () => active;

  return { notifyActivity, stop, dispose, isActive };
};

export interface RemoteTypingTracker {
  /** Handle an incoming remote typing status event. */
  handleTypingEvent: (isTyping: boolean) => void;
  /** Immediately clear remote typing indicator (e.g. when a chat message arrives). */
  clear: () => void;
  /** Cancel pending timers without emitting (for cleanup). */
  dispose: () => void;
}

/**
 * Tracks remote peer typing state and auto-clears it after `timeoutMs` (default 3s)
 * of inactivity or when explicitly cleared.
 */
export const createRemoteTypingTracker = (
  onChange: (isTyping: boolean) => void,
  timeoutMs: number = REMOTE_TYPING_TIMEOUT_MS,
): RemoteTypingTracker => {
  let active = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const clear = () => {
    clearTimer();
    if (active) {
      active = false;
      onChange(false);
    }
  };

  const handleTypingEvent = (isTyping: boolean) => {
    if (!isTyping) {
      clear();
      return;
    }

    clearTimer();
    if (!active) {
      active = true;
      onChange(true);
    }
    timer = setTimeout(clear, timeoutMs);
  };

  const dispose = () => {
    clearTimer();
    active = false;
  };

  return { handleTypingEvent, clear, dispose };
};
