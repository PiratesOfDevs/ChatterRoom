import { logger } from './utils/logger.js';
import { HEARTBEAT_LIVENESS_WINDOW_MS } from './websocket/heartbeat.js';

/** Default cap on participants per room (issue #62). */
export const DEFAULT_MAX_ROOM_PARTICIPANTS = 50;

/** Default idle time before a room is reaped: 5 minutes. */
export const DEFAULT_ROOM_IDLE_TTL_MS = 5 * 60_000;



/** Default maximum messages sent */
export const DEFAULT_MAX_MESSAGES = 30;

/** Default window for messages sent in 10 seconds */
export const DEFAULT_WINDOW_MS = 10000;

/** Default maximum number of rooms that can be created  */
export const DEFAULT_ROOM_CREATE_MAX = 5;

/** Default  window that rooms can be created in one minute*/
export const DEFAULT_ROOM_CREATE_WINDOW_MS = 60000;


/**
 * The idle TTL must be longer than the heartbeat liveness window (ping
 * interval + pong timeout). Otherwise a healthy room whose members only
 * answer pings could be reaped between two pongs.
 */
export const MIN_ROOM_IDLE_TTL_MS = HEARTBEAT_LIVENESS_WINDOW_MS * 2;

export interface RoomLimits {
  /** Maximum sockets allowed in one room. */
  maxParticipants: number;
  /** Milliseconds without activity (message or pong) before a room is reaped. */
  idleTtlMs: number;
}

export interface RateLimitConfig {
  /** max messages allowed per window */
  maxMessages: number;
  /** Time window for  message rate limiting in milliseconds */
  windowMs: number;
/** Maximum room creations allowed per room-creation window */
  createMax: number;
  /** Time window for room creation rate limiting in milliseconds */
  createWindowMax: number;
}


/**
 * Parse a positive integer from an environment value.
 * Returns the fallback (and logs a warning) when the value is set but invalid
 * or below `min`.
 */
export const parsePositiveInt = (
  name: string,
  raw: string | undefined,
  fallback: number,
  min = 1,
): number => {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (Number.isSafeInteger(value) && value >= min) return value;
  logger.warn(`Invalid ${name}="${raw}" (must be an integer >= ${min}); using default ${fallback}`);
  return fallback;
};

/**
 * Read room limits from the environment:
 * - MAX_ROOM_PARTICIPANTS (default 50)
 * - ROOM_IDLE_TTL_MS (default 300000, minimum 2x the heartbeat liveness window)
 */
export const loadRoomLimits = (env: NodeJS.ProcessEnv = process.env): RoomLimits => ({
  maxParticipants: parsePositiveInt(
    'MAX_ROOM_PARTICIPANTS',
    env.MAX_ROOM_PARTICIPANTS,
    DEFAULT_MAX_ROOM_PARTICIPANTS,
  ),
  idleTtlMs: parsePositiveInt(
    'ROOM_IDLE_TTL_MS',
    env.ROOM_IDLE_TTL_MS,
    DEFAULT_ROOM_IDLE_TTL_MS,
    MIN_ROOM_IDLE_TTL_MS,
  ),
});

/** Read rate limits from the environment */
export const loadRateLimitConfig = (env: NodeJS.ProcessEnv = process.env): RateLimitConfig => ({
  maxMessages: parsePositiveInt(
    'MAX_MESSAGES',
    env.MAX_MESSAGES,
    DEFAULT_MAX_MESSAGES,
  ),
  windowMs: parsePositiveInt(
    'WINDOWMS',
    env.WINDOW_MS,
    DEFAULT_WINDOW_MS,
  ),
  createMax: parsePositiveInt(
    'ROOM_CREATE_MAX',
    env.ROOM_CREATE_MAX,
    DEFAULT_ROOM_CREATE_MAX,
  ),
  createWindowMax: parsePositiveInt(
    'ROOM_CREATE_WINDOW_MS',
    env.ROOM_CREATE_WINDOW_MS,
    DEFAULT_ROOM_CREATE_WINDOW_MS
  )
})


