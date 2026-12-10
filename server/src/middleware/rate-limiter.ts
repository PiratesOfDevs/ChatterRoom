import type { WebSocket } from 'ws';
import { loadRateLimitConfig } from '../config.js';

type BucketEntry = {
  tokens: number;
  lastRefillMS: number;
  lastSeenMS: number;
};

const messageBuckets = new Map<WebSocket, BucketEntry>();
const roomCreationBuckets = new Map<string, BucketEntry>();

/** Refill a keyed bucket over time, then spend one token if available. */
const consumeToken = <K>(
  buckets: Map<K, BucketEntry>,
  key: K,
  maxTokens: number,
  windowMs: number,
  now: number,
): boolean => {
  const refillRatePerMs = maxTokens / windowMs;
  const entry = buckets.get(key);

  if (!entry) {
    buckets.set(key, { tokens: maxTokens - 1, lastRefillMS: now, lastSeenMS: now });
    return true;
  }

  const elapsedMs = Math.max(0, now - entry.lastRefillMS);
  entry.tokens = Math.min(maxTokens, entry.tokens + elapsedMs * refillRatePerMs);
  entry.lastRefillMS = now;
  entry.lastSeenMS = now;

  if (entry.tokens < 1) return false;

  entry.tokens -= 1;
  return true;
};

/**
 * Check the configured message limit using a token bucket keyed by connection.
 *
 * @param connection - The WebSocket connection receiving the message
 * @param now - Current time in milliseconds; injectable for deterministic tests
 * @returns Whether the message is allowed
 */
export const checkRateLimit = (connection: WebSocket, now: number = Date.now()): boolean => {
  const { maxMessages, windowMs } = loadRateLimitConfig();
  return consumeToken(messageBuckets, connection, maxMessages, windowMs, now);
};

/** Check the configured room-creation limit using a separate per-IP token bucket. */
export const checkRoomCreateLimit = (ip: string, now: number = Date.now()): boolean => {
  const { createMax, createWindowMax } = loadRateLimitConfig();
  return consumeToken(roomCreationBuckets, ip, createMax, createWindowMax, now);
};

/** Forget a disconnected connection's message bucket. */
export const removeConnectionRateLimit = (connection: WebSocket): void => {
  messageBuckets.delete(connection);
};

/**
 * Clear message and room-creation bucket state. Intended for tests, which may
 * reuse the same client IP across test cases.
 */
export const resetRateLimits = (): void => {
  messageBuckets.clear();
  roomCreationBuckets.clear();
};

/** Delete buckets that have not been used within their configured window. */
const sweepMap = <K>(buckets: Map<K, BucketEntry>, maxAgeMs: number, now: number): void => {
  for (const [key, entry] of buckets) {
    if (now - entry.lastSeenMS >= maxAgeMs) {
      buckets.delete(key);
    }
  }
};

/** Clean up inactive buckets from both limit maps to prevent memory leaks. */
export const cleanupRateLimits = (now: number = Date.now()): void => {
  const { windowMs, createWindowMax } = loadRateLimitConfig();
  sweepMap(messageBuckets, windowMs, now);
  sweepMap(roomCreationBuckets, createWindowMax, now);
};

// Cleanup is a backstop for stale IP entries and is not required for socket cleanup.
setInterval(cleanupRateLimits, 60_000).unref();
