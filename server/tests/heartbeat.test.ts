import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';
import { PING_INTERVAL_MS, PONG_TIMEOUT_MS, startHeartbeat } from '../src/websocket/heartbeat.js';

const createSocket = () => {
  const emitter = new EventEmitter() as EventEmitter & {
    OPEN: number;
    readyState: number;
    ping: ReturnType<typeof vi.fn>;
    terminate: ReturnType<typeof vi.fn>;
  };
  emitter.OPEN = 1;
  emitter.readyState = 1;
  emitter.ping = vi.fn();
  emitter.terminate = vi.fn();
  return emitter;
};

describe('startHeartbeat', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls onAlive on every pong (used to mark the room active, #62)', () => {
    vi.useFakeTimers();
    const socket = createSocket();
    const onAlive = vi.fn();
    startHeartbeat(socket as unknown as WebSocket, onAlive);

    vi.advanceTimersByTime(PING_INTERVAL_MS);
    socket.emit('pong');
    vi.advanceTimersByTime(PING_INTERVAL_MS);
    socket.emit('pong');

    expect(onAlive).toHaveBeenCalledTimes(2);
    expect(socket.terminate).not.toHaveBeenCalled();
    socket.emit('close');
  });

  it('still terminates unresponsive sockets and works without a callback', () => {
    vi.useFakeTimers();
    const socket = createSocket();
    startHeartbeat(socket as unknown as WebSocket);

    vi.advanceTimersByTime(PING_INTERVAL_MS + PONG_TIMEOUT_MS);
    expect(socket.ping).toHaveBeenCalledOnce();
    expect(socket.terminate).toHaveBeenCalledOnce();

    socket.emit('close');
    expect(vi.getTimerCount()).toBe(0);
  });
});
