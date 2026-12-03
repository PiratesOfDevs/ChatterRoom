import { createHash, randomBytes } from 'node:crypto';

/** Random per-process salt: tags are stable within one run, unlinkable across runs. */
const SALT = randomBytes(16);

/**
 * Short, non-reversible tag for a room ID, for log correlation only (issue #61).
 * Room IDs and client IPs must never be written to logs; use this instead.
 *
 * @param roomId - The room identifier
 * @returns 8 hex characters, e.g. `room#3fa9c01b`
 */
export const roomTag = (roomId: string): string =>
  `room#${createHash('sha256').update(SALT).update(roomId).digest('hex').slice(0, 8)}`;
