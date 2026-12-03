import { describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';
import {
  DEFAULT_ERROR_MESSAGES,
  ERROR_CODES,
  buildErrorFrame,
  sendError,
} from '../src/websocket/errors.js';
import { roomTag } from '../src/utils/log-safe.js';
import { readServerVersion } from '../src/index.js';

const createSocket = (readyState = 1) =>
  ({ OPEN: 1, readyState, send: vi.fn() }) as unknown as WebSocket & {
    send: ReturnType<typeof vi.fn>;
  };

describe('error frames (#61)', () => {
  it('defines exactly the three issue codes', () => {
    expect(Object.values(ERROR_CODES).sort()).toEqual(['INVALID_PAYLOAD', 'RATE_LIMITED', 'ROOM_FULL']);
  });

  it.each(Object.values(ERROR_CODES))('builds { type, code, message } for %s', (code) => {
    expect(buildErrorFrame(code)).toEqual({
      type: 'error',
      code,
      message: DEFAULT_ERROR_MESSAGES[code],
    });
  });

  it('lets the server override the message', () => {
    expect(buildErrorFrame('INVALID_PAYLOAD', 'Payload too large')).toEqual({
      type: 'error',
      code: 'INVALID_PAYLOAD',
      message: 'Payload too large',
    });
  });

  it('sends the serialized frame on an open socket', () => {
    const socket = createSocket();
    expect(sendError(socket, 'RATE_LIMITED')).toBe(true);
    expect(JSON.parse(socket.send.mock.calls[0][0] as string)).toEqual({
      type: 'error',
      code: 'RATE_LIMITED',
      message: 'Rate limit exceeded',
    });
  });

  it('does nothing on a socket that is not open', () => {
    const socket = createSocket(3);
    expect(sendError(socket, 'ROOM_FULL')).toBe(false);
    expect(socket.send).not.toHaveBeenCalled();
  });
});

describe('roomTag (log-safe room identifier)', () => {
  it('is stable within a process and never contains the room id', () => {
    const tag = roomTag('my-private-room');
    expect(tag).toBe(roomTag('my-private-room'));
    expect(tag).toMatch(/^room#[0-9a-f]{8}$/);
    expect(tag).not.toContain('my-private-room');
  });

  it('differs between rooms', () => {
    expect(roomTag('room-a')).not.toBe(roomTag('room-b'));
  });
});

describe('readServerVersion', () => {
  it('reads the version from server/package.json', () => {
    expect(readServerVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('falls back to "unknown" when the file is missing', () => {
    expect(readServerVersion(new URL('file:///does/not/exist/package.json'))).toBe('unknown');
  });
});
