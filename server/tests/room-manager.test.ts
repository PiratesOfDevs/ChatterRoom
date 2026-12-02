import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';
import { RoomManager } from '../src/websocket/room-manager.js';
import { CLOSE_CODES } from '../src/websocket/close-codes.js';
import {
  DEFAULT_MAX_ROOM_PARTICIPANTS,
  DEFAULT_ROOM_IDLE_TTL_MS,
  MIN_ROOM_IDLE_TTL_MS,
  loadRoomLimits,
} from '../src/config.js';

const createSocket = (readyState = 1): WebSocket =>
  ({
    readyState,
    send: vi.fn(),
    close: vi.fn(),
    terminate: vi.fn(),
  }) as unknown as WebSocket;

/** A manually advanced clock for idle-TTL tests. */
const createClock = (start = 1_000_000) => {
  let t = start;
  return {
    now: () => t,
    advance: (ms: number) => {
      t += ms;
    },
  };
};

describe('RoomManager', () => {
  it('creates a room on first join and adds clients without duplicates', () => {
    const manager = new RoomManager();
    const client = createSocket();

    manager.createOrJoin('room-a', client);
    manager.createOrJoin('room-a', client);

    expect(manager.getRoomSize('room-a')).toBe(1);
  });

  it('checks whether a client is already in a room', () => {
    const manager = new RoomManager();
    const client = createSocket();

    expect(manager.isClientInRoom('room-a', client)).toBe(false);
    manager.createOrJoin('room-a', client);
    expect(manager.isClientInRoom('room-a', client)).toBe(true);
    expect(manager.isClientInRoom('room-b', client)).toBe(false);
  });

  it('removes clients and destroys the room when the last client leaves', () => {
    const manager = new RoomManager();
    const first = createSocket();
    const second = createSocket();

    manager.createOrJoin('room-a', first);
    manager.createOrJoin('room-a', second);
    manager.leave('room-a', first);

    expect(manager.getRoomSize('room-a')).toBe(1);

    manager.leave('room-a', second);
    expect(manager.getRoomSize('room-a')).toBe(0);

    manager.createOrJoin('room-a', first);
    expect(manager.getRoomSize('room-a')).toBe(1);
  });

  it('broadcasts to open room members other than the sender', () => {
    const manager = new RoomManager();
    const sender = createSocket();
    const recipient = createSocket();
    const closedClient = createSocket(3);

    manager.createOrJoin('room-a', sender);
    manager.createOrJoin('room-a', recipient);
    manager.createOrJoin('room-a', closedClient);

    manager.broadcast('room-a', 'hello', sender);

    expect(sender.send).not.toHaveBeenCalled();
    expect(recipient.send).toHaveBeenCalledOnce();
    expect(recipient.send).toHaveBeenCalledWith('hello');
    expect(closedClient.send).not.toHaveBeenCalled();
  });

  it('returns zero and safely broadcasts for a missing room', () => {
    const manager = new RoomManager();

    expect(manager.getRoomSize('missing')).toBe(0);
    expect(() => manager.broadcast('missing', 'hello')).not.toThrow();
  });
});

describe('RoomManager capacity (#62)', () => {
  it('defaults to 50 participants per room', () => {
    const manager = new RoomManager();
    const clients = Array.from({ length: DEFAULT_MAX_ROOM_PARTICIPANTS + 1 }, () => createSocket());
    const results = clients.map((c) => manager.createOrJoin('room-a', c));

    expect(results.filter((r) => r === 'joined')).toHaveLength(50);
    expect(results.at(-1)).toBe('full');
    expect(manager.getRoomSize('room-a')).toBe(50);
  });

  it('refuses the (N+1)th client and keeps it out of the room', () => {
    const manager = new RoomManager({ maxParticipants: 2 });
    const [a, b, c] = [createSocket(), createSocket(), createSocket()];

    expect(manager.createOrJoin('room-a', a)).toBe('joined');
    expect(manager.createOrJoin('room-a', b)).toBe('joined');
    expect(manager.canJoin('room-a', c)).toBe(false);
    expect(manager.createOrJoin('room-a', c)).toBe('full');

    expect(manager.getRoomSize('room-a')).toBe(2);
    expect(manager.isClientInRoom('room-a', c)).toBe(false);
  });

  it('does not count an existing member twice against the cap', () => {
    const manager = new RoomManager({ maxParticipants: 1 });
    const a = createSocket();

    expect(manager.createOrJoin('room-a', a)).toBe('joined');
    expect(manager.canJoin('room-a', a)).toBe(true);
    expect(manager.createOrJoin('room-a', a)).toBe('already-joined');
    expect(manager.getRoomSize('room-a')).toBe(1);
  });

  it('frees a slot when a member leaves', () => {
    const manager = new RoomManager({ maxParticipants: 2 });
    const [a, b, c] = [createSocket(), createSocket(), createSocket()];
    manager.createOrJoin('room-a', a);
    manager.createOrJoin('room-a', b);
    expect(manager.createOrJoin('room-a', c)).toBe('full');

    manager.leave('room-a', a);
    expect(manager.createOrJoin('room-a', c)).toBe('joined');
    expect(manager.getRoomSize('room-a')).toBe(2);
  });

  it('applies the cap per room', () => {
    const manager = new RoomManager({ maxParticipants: 1 });
    manager.createOrJoin('room-a', createSocket());

    expect(manager.createOrJoin('room-a', createSocket())).toBe('full');
    expect(manager.createOrJoin('room-b', createSocket())).toBe('joined');
  });

  it('joinRoom does not broadcast room_info for a refused join', () => {
    const manager = new RoomManager({ maxParticipants: 1 });
    const member = createSocket();
    manager.joinRoom('room-a', member);
    vi.mocked(member.send).mockClear();

    expect(manager.joinRoom('room-a', createSocket())).toBe('full');
    expect(member.send).not.toHaveBeenCalled();
  });
});

describe('RoomManager idle reaper (#62)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reaps a room idle for longer than the TTL and closes its sockets with 4002', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    const [a, b] = [createSocket(), createSocket()];
    manager.createOrJoin('room-a', a);
    manager.createOrJoin('room-a', b);

    clock.advance(60_001);
    expect(manager.sweepIdleRooms()).toEqual(['room-a']);

    expect(manager.getRoomSize('room-a')).toBe(0);
    expect(manager.getRoomCount()).toBe(0);
    for (const s of [a, b]) {
      expect(s.close).toHaveBeenCalledWith(CLOSE_CODES.ROOM_IDLE, 'Room closed for inactivity');
    }
  });

  it('does not reap a room exactly at the TTL', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    manager.createOrJoin('room-a', createSocket());

    clock.advance(60_000);
    expect(manager.sweepIdleRooms()).toEqual([]);
    expect(manager.getRoomSize('room-a')).toBe(1);
  });

  it('never reaps a room that keeps seeing activity (messages or pongs)', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    manager.createOrJoin('room-a', createSocket());

    // 10 minutes of heartbeat traffic: a pong every 30 s
    for (let i = 0; i < 20; i++) {
      clock.advance(30_000);
      manager.touch('room-a');
      expect(manager.sweepIdleRooms()).toEqual([]);
    }
    expect(manager.getRoomSize('room-a')).toBe(1);
  });

  it('a new member joining counts as activity', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    manager.createOrJoin('room-a', createSocket());

    clock.advance(50_000);
    manager.createOrJoin('room-a', createSocket());
    clock.advance(50_000);

    expect(manager.sweepIdleRooms()).toEqual([]);
  });

  it('only reaps idle rooms and leaves active ones alone', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    const idle = createSocket();
    const active = createSocket();
    manager.createOrJoin('idle-room', idle);
    manager.createOrJoin('active-room', active);

    clock.advance(45_000);
    manager.touch('active-room');
    clock.advance(45_000);

    expect(manager.sweepIdleRooms()).toEqual(['idle-room']);
    expect(manager.getRoomSize('active-room')).toBe(1);
    expect(active.close).not.toHaveBeenCalled();
  });

  it('terminates sockets that are not OPEN instead of closing them', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    const closing = createSocket(2);
    manager.createOrJoin('room-a', closing);

    clock.advance(60_001);
    manager.sweepIdleRooms();

    expect(closing.terminate).toHaveBeenCalledOnce();
    expect(closing.close).not.toHaveBeenCalled();
  });

  it('is safe when reaped sockets later fire close and leaveRoom runs', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    const a = createSocket();
    manager.joinRoom('room-a', a);

    clock.advance(60_001);
    manager.sweepIdleRooms();

    expect(() => manager.leaveRoom('room-a', a)).not.toThrow();
    expect(manager.getRoomCount()).toBe(0);
  });

  it('keeps sweeping if closing one socket throws', () => {
    const clock = createClock();
    const manager = new RoomManager({ idleTtlMs: 60_000, now: clock.now });
    const broken = createSocket();
    vi.mocked(broken.close).mockImplementation(() => {
      throw new Error('boom');
    });
    const healthy = createSocket();
    manager.createOrJoin('room-a', broken);
    manager.createOrJoin('room-a', healthy);

    clock.advance(60_001);
    expect(() => manager.sweepIdleRooms()).not.toThrow();
    expect(healthy.close).toHaveBeenCalledOnce();
  });

  it('touch is a no-op for unknown rooms', () => {
    const manager = new RoomManager();
    expect(() => manager.touch('missing')).not.toThrow();
    expect(manager.getRoomCount()).toBe(0);
  });

  it('startReaper sweeps on a timer and stopReaper stops it', () => {
    vi.useFakeTimers();
    const manager = new RoomManager({ idleTtlMs: 100_000 });
    const a = createSocket();
    manager.createOrJoin('room-a', a);

    manager.startReaper();
    manager.startReaper(); // idempotent
    vi.advanceTimersByTime(100_000);
    expect(manager.getRoomSize('room-a')).toBe(1);

    vi.advanceTimersByTime(60_000); // next sweep after the TTL has passed
    expect(manager.getRoomSize('room-a')).toBe(0);
    expect(a.close).toHaveBeenCalledWith(CLOSE_CODES.ROOM_IDLE, 'Room closed for inactivity');

    const b = createSocket();
    manager.createOrJoin('room-b', b);
    manager.stopReaper();
    vi.advanceTimersByTime(1_000_000);
    expect(manager.getRoomSize('room-b')).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Room limit configuration (#62)', () => {
  it('uses the defaults when nothing is set', () => {
    expect(loadRoomLimits({})).toEqual({
      maxParticipants: DEFAULT_MAX_ROOM_PARTICIPANTS,
      idleTtlMs: DEFAULT_ROOM_IDLE_TTL_MS,
    });
  });

  it('reads valid values from the environment', () => {
    expect(loadRoomLimits({ MAX_ROOM_PARTICIPANTS: '10', ROOM_IDLE_TTL_MS: '600000' })).toEqual({
      maxParticipants: 10,
      idleTtlMs: 600_000,
    });
  });

  it.each(['0', '-5', 'abc', '2.5', ' '])('falls back for MAX_ROOM_PARTICIPANTS=%j', (raw) => {
    expect(loadRoomLimits({ MAX_ROOM_PARTICIPANTS: raw }).maxParticipants).toBe(
      DEFAULT_MAX_ROOM_PARTICIPANTS,
    );
  });

  it('falls back when ROOM_IDLE_TTL_MS is shorter than the heartbeat allows', () => {
    expect(
      loadRoomLimits({ ROOM_IDLE_TTL_MS: String(MIN_ROOM_IDLE_TTL_MS - 1) }).idleTtlMs,
    ).toBe(DEFAULT_ROOM_IDLE_TTL_MS);
    expect(loadRoomLimits({ ROOM_IDLE_TTL_MS: String(MIN_ROOM_IDLE_TTL_MS) }).idleTtlMs).toBe(
      MIN_ROOM_IDLE_TTL_MS,
    );
  });
});
