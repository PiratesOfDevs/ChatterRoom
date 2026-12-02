import { logger } from './utils/logger.js';
import { HEARTBEAT_LIVENESS_WINDOW_MS } from './websocket/heartbeat.js';

/** Default cap on participants per room (issue #62). */
export const DEFAULT_MAX_ROOM_PARTICIPANTS = 50;

/** Default idle time before a room is reaped: 5 minutes. */
export const DEFAULT_ROOM_IDLE_TTL_MS = 5 * 60_000;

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
