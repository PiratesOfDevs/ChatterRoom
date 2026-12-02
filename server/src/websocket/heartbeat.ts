import type { WebSocket } from 'ws';

export const PING_INTERVAL_MS = 30_000;
export const PONG_TIMEOUT_MS = 10_000;

/** Longest a live socket can go without proving it is alive (ping interval + pong timeout). */
export const HEARTBEAT_LIVENESS_WINDOW_MS = PING_INTERVAL_MS + PONG_TIMEOUT_MS;

/**
 * Start a ping/pong heartbeat for one socket.
 * Terminates the socket if a ping is not answered within PONG_TIMEOUT_MS.
 * Timers are cleared automatically when the socket closes.
 *
 * @param socket - The WebSocket to monitor
 * @param onAlive - Optional callback run on every pong, e.g. to mark the room as active
 */
export const startHeartbeat = (socket: WebSocket, onAlive?: () => void): void => {
  let pongTimer: NodeJS.Timeout | undefined;

  const interval = setInterval(() => {
    if (socket.readyState !== socket.OPEN) return;
    socket.ping();
    pongTimer = setTimeout(() => socket.terminate(), PONG_TIMEOUT_MS);
  }, PING_INTERVAL_MS);

  socket.on('pong', () => {
    clearTimeout(pongTimer);
    pongTimer = undefined;
    onAlive?.();
  });

  socket.once('close', () => {
    clearInterval(interval);
    clearTimeout(pongTimer);
  });
};
