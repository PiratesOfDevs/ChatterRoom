import type { WebSocket } from 'ws';

/**
 * Machine-readable error codes sent to clients in `{ type: 'error', code, message }`
 * frames (issue #61). Clients should branch on `code`, never on `message`.
 */
export const ERROR_CODES = {
  /** The frame was malformed JSON, the wrong shape, binary, or too large. */
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  /** The connection exceeded its message limit or its IP exceeded the room-creation limit. */
  RATE_LIMITED: 'RATE_LIMITED',
  /** The room is at MAX_ROOM_PARTICIPANTS; followed by close code 4001. */
  ROOM_FULL: 'ROOM_FULL',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/** Default human-readable text per code. Never includes client input. */
export const DEFAULT_ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_PAYLOAD: 'Invalid payload',
  RATE_LIMITED: 'Rate limit exceeded',
  ROOM_FULL: 'Room is full',
};

/** The exact shape of every error frame the server sends. */
export interface ErrorFrame {
  type: 'error';
  code: ErrorCode;
  message: string;
}

/** Build an error frame. `message` must be server-defined text, never client input. */
export const buildErrorFrame = (
  code: ErrorCode,
  message: string = DEFAULT_ERROR_MESSAGES[code],
): ErrorFrame => ({ type: 'error', code, message });

/**
 * Send a structured error frame if the socket is still open.
 *
 * @returns Whether the frame was sent
 */
export const sendError = (socket: WebSocket, code: ErrorCode, message?: string): boolean => {
  if (socket.readyState !== socket.OPEN) return false;
  socket.send(JSON.stringify(buildErrorFrame(code, message)));
  return true;
};
