/**
 * Application WebSocket close codes (RFC 6455 reserves 4000-4999 for apps).
 * The client treats all of these as terminal and does not auto-reconnect.
 */
export const CLOSE_CODES = {
  /** The connection URL had no room id. */
  MISSING_ROOM_ID: 4000,
  /** The room already has MAX_ROOM_PARTICIPANTS members. */
  ROOM_FULL: 4001,
  /** The room was reaped after ROOM_IDLE_TTL_MS without activity. */
  ROOM_IDLE: 4002,
  POLICY_VIOLATION: 1008,
} as const;

export const CLOSE_REASONS = {
  [CLOSE_CODES.MISSING_ROOM_ID]: 'Missing room ID',
  [CLOSE_CODES.ROOM_FULL]: 'Room is full',
  [CLOSE_CODES.ROOM_IDLE]: 'Room closed for inactivity',
} as const;
