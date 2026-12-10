import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import WebSocket from 'ws';
import { buildServer, parsePort, type HealthResponse } from '../src/index.js';
import { loadRateLimitConfig } from '../src/config.js';
import { resetRateLimits } from '../src/middleware/rate-limiter.js';

interface ErrorFrame {
  type: 'error';
  code: string;
  message: string;
}

/** Resolve with the next `type: 'error'` frame a socket receives. */
const nextError = (ws: WebSocket) =>
  new Promise<ErrorFrame>((resolve) => {
    const onMessage = (data: WebSocket.RawData) => {
      const parsed = JSON.parse(data.toString()) as { type: string };
      if (parsed.type === 'error') {
        ws.off('message', onMessage);
        resolve(parsed as ErrorFrame);
      }
    };
    ws.on('message', onMessage);
  });

describe('Fastify Server (#36)', () => {
  let app: FastifyInstance | undefined;

  afterEach(async () => {
    resetRateLimits();
    if (app) {
      await app.close();
      app = undefined;
    }
  });

  it('parses PORT with fallback to 3001 on missing or invalid values', () => {
    expect(parsePort(undefined)).toBe(3001);
    expect(parsePort('4500')).toBe(4500);
    expect(parsePort('invalid')).toBe(3001);
    expect(parsePort('0')).toBe(3001);
    expect(parsePort('70000')).toBe(3001);
  });

  it('responds to GET /health with status ok and security headers', async () => {
    app = await buildServer();
    const res = await app.inject({ method: 'GET', url: '/health' });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string; timestamp: number }>();
    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('number');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  it('configures CORS for the client origin', async () => {
    app = await buildServer({ clientUrl: 'http://localhost:5173' });
    const res = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://localhost:5173' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('handles WebSocket upgrades at /ws/:roomId and relays chat messages', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');

    const ws1 = new WebSocket(`${wsBase}/ws/room-alpha`);
    const ws2 = new WebSocket(`${wsBase}/ws/room-alpha`);

    await Promise.all([
      new Promise<void>((resolve) => ws1.once('open', () => resolve())),
      new Promise<void>((resolve) => ws2.once('open', () => resolve())),
    ]);

    const received = new Promise<string>((resolve) => {
      ws2.on('message', (data) => {
        const text = data.toString();
        const parsed = JSON.parse(text) as { type: string };
        if (parsed.type === 'chat') {
          resolve(text);
        }
      });
    });

    ws1.send(JSON.stringify({ type: 'chat', data: { ciphertext: 'abc', iv: 'xyz' } }));

    const relayed = JSON.parse(await received) as {
      type: string;
      data: { ciphertext: string; iv: string };
    };
    expect(relayed).toEqual({
      type: 'chat',
      data: { ciphertext: 'abc', iv: 'xyz' },
    });

    ws1.close();
    ws2.close();
  });

  it('routes join, message, key-exchange, and leave protocol types', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');

    const sender = new WebSocket(`${wsBase}/ws/protocol-room`);
    const recipient = new WebSocket(`${wsBase}/ws/protocol-room`);
    let roomInfoCount = 0;
    const firstRoomInfo = new Promise<void>((resolve) => {
      recipient.on('message', (data) => {
        const parsed = JSON.parse(data.toString()) as { type: string };
        if (parsed.type === 'room_info') {
          roomInfoCount += 1;
          resolve();
        }
      });
    });

    await Promise.all([
      new Promise<void>((resolve) => sender.once('open', () => resolve())),
      new Promise<void>((resolve) => recipient.once('open', () => resolve())),
    ]);
    await firstRoomInfo;

    const receiveType = (socket: WebSocket, type: string): Promise<string> =>
      new Promise((resolve) => {
        socket.on('message', (data) => {
          const parsed = JSON.parse(data.toString()) as { type: string };
          if (parsed.type === type) resolve(data.toString());
        });
      });

    const roomInfoCountBeforeJoin = roomInfoCount;
    const joinReceived = receiveType(recipient, 'join');
    sender.send(JSON.stringify({ type: 'join', data: { clientId: 'sender' } }));
    expect(JSON.parse(await joinReceived)).toEqual({
      type: 'join',
      data: { clientId: 'sender' },
    });
    expect(roomInfoCount).toBe(roomInfoCountBeforeJoin);

    const messageReceived = receiveType(recipient, 'message');
    sender.send(JSON.stringify({ type: 'message', data: { ciphertext: 'secret', iv: 'iv' } }));
    expect(JSON.parse(await messageReceived)).toEqual({
      type: 'message',
      data: { ciphertext: 'secret', iv: 'iv' },
    });

    const keyReceived = receiveType(recipient, 'key-exchange');
    sender.send(JSON.stringify({ type: 'key-exchange', data: { publicKey: 'key' } }));
    expect(JSON.parse(await keyReceived)).toEqual({
      type: 'key-exchange',
      data: { publicKey: 'key' },
    });

    const leaveReceived = receiveType(recipient, 'leave');
    sender.send(JSON.stringify({ type: 'leave' }));
    expect(JSON.parse(await leaveReceived)).toEqual({ type: 'leave' });

    sender.close();
    recipient.close();
  });

  it('relays stringified encrypted payloads unchanged, as the React client sends them (#15)', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');

    const sender = new WebSocket(`${wsBase}/ws/room-string-payload`);
    const recipient = new WebSocket(`${wsBase}/ws/room-string-payload`);
    await Promise.all([
      new Promise<void>((resolve) => sender.once('open', () => resolve())),
      new Promise<void>((resolve) => recipient.once('open', () => resolve())),
    ]);

    const received = new Promise<string>((resolve) => {
      recipient.on('message', (data) => {
        const parsed = JSON.parse(data.toString()) as { type: string };
        if (parsed.type === 'chat') resolve(data.toString());
      });
    });

    const encrypted = JSON.stringify({ ciphertext: 'YWJj', iv: 'aXY=' });
    sender.send(JSON.stringify({ type: 'chat', data: encrypted }));

    expect(JSON.parse(await received)).toEqual({ type: 'chat', data: encrypted });

    sender.close();
    recipient.close();
  });

  it('returns a structured error frame for invalid payloads and keeps the connection open (#15)', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');

    const socket = new WebSocket(`${wsBase}/ws/room-invalid-payload`);
    await new Promise<void>((resolve) => socket.once('open', () => resolve()));

    const errorFrame = nextError(socket);
    socket.send(JSON.stringify({ type: 'chat', data: 'not-an-encrypted-payload' }));

    expect(await errorFrame).toEqual({
      type: 'error',
      code: 'INVALID_PAYLOAD',
      message: 'Invalid message format',
    });
    expect(socket.readyState).toBe(WebSocket.OPEN);
    socket.close();
  });

  it('rejects malformed JSON and JSON without a type field', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');
    const socket = new WebSocket(`${wsBase}/ws/validation-room`);

    await new Promise<void>((resolve) => socket.once('open', () => resolve()));

    const firstError = nextError(socket);
    socket.send('{not-json');
    expect(await firstError).toEqual({
      type: 'error',
      code: 'INVALID_PAYLOAD',
      message: 'Malformed JSON',
    });

    const secondError = nextError(socket);
    socket.send(JSON.stringify({ data: 'missing type' }));
    expect(await secondError).toEqual({
      type: 'error',
      code: 'INVALID_PAYLOAD',
      message: 'Invalid message format',
    });

    socket.close();
  });

  it('closes WebSocket connections to /ws without a room ID using code 4000', async () => {
    app = await buildServer();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsBase = address.replace('http://', 'ws://');

    const closeCode = await new Promise<number>((resolve) => {
      const ws = new WebSocket(`${wsBase}/ws`);
      ws.on('close', (code) => resolve(code));
    });

    expect(closeCode).toBe(4000);
  });

  describe('room capacity (#62)', () => {
    const openSocket = (url: string) =>
      new Promise<WebSocket>((resolve, reject) => {
        const ws = new WebSocket(url);
        ws.once('open', () => resolve(ws));
        ws.once('error', reject);
      });

    const closeInfo = (ws: WebSocket) =>
      new Promise<{ code: number; reason: string }>((resolve) => {
        ws.once('close', (code, reason) => resolve({ code, reason: reason.toString() }));
      });

    it('closes the 51st connection to a room with 4001 "Room is full"', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const url = `${address.replace('http://', 'ws://')}/ws/room-capacity`;

      const members = await Promise.all(Array.from({ length: 50 }, () => openSocket(url)));

      const extra = new WebSocket(url);
      const extraError = nextError(extra);
      expect(await closeInfo(extra)).toEqual({ code: 4001, reason: 'Room is full' });
      // #61: a ROOM_FULL error frame arrives before the 4001 close
      expect(await extraError).toEqual({ type: 'error', code: 'ROOM_FULL', message: 'Room is full' });

      // Existing members are unaffected and a freed slot can be reused.
      expect(members.every((m) => m.readyState === WebSocket.OPEN)).toBe(true);
      const leaving = members.pop()!;
      const left = closeInfo(leaving);
      leaving.close();
      await left;
      const replacement = await openSocket(url);
      expect(replacement.readyState).toBe(WebSocket.OPEN);

      for (const m of [...members, replacement]) m.close();
    });

    it('caps re-joining after leave, so leave + join cannot bypass the limit', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const url = `${address.replace('http://', 'ws://')}/ws/room-rejoin`;

      const members = await Promise.all(Array.from({ length: 50 }, () => openSocket(url)));
      const leaver = members[0];
      leaver.send(JSON.stringify({ type: 'leave' }));

      // Wait until the server has processed the leave by filling the freed slot.
      let newcomer: WebSocket | undefined;
      for (let i = 0; i < 20 && !newcomer; i++) {
        await new Promise((r) => setTimeout(r, 25));
        const candidate = new WebSocket(url);
        const outcome = await Promise.race([
          new Promise<'open'>((r) => candidate.once('open', () => r('open'))),
          closeInfo(candidate).then(() => 'closed' as const),
        ]);
        if (outcome === 'open') newcomer = candidate;
      }
      expect(newcomer).toBeDefined();

      const rejected = closeInfo(leaver);
      const rejectedError = nextError(leaver);
      leaver.send(JSON.stringify({ type: 'join' }));
      expect(await rejectedError).toEqual({
        type: 'error',
        code: 'ROOM_FULL',
        message: 'Room is full',
      });
      expect(await rejected).toEqual({ code: 4001, reason: 'Room is full' });

      for (const m of [...members.slice(1), newcomer!]) m.close();
    });
  });
    

  describe('structured error codes (#61)', () => {
    const connect = async (room: string) => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const ws = new WebSocket(`${address.replace('http://', 'ws://')}/ws/${room}`);
      await new Promise<void>((resolve) => ws.once('open', () => resolve()));
      return ws;
    };

    it.each([
      ['malformed JSON', '{oops', 'Malformed JSON'],
      ['unknown type', JSON.stringify({ type: 'nope' }), 'Invalid message format'],
      ['extra envelope key', JSON.stringify({ type: 'join', ip: '1.2.3.4' }), 'Invalid message format'],
      ['oversize frame', JSON.stringify({ type: 'chat', data: 'x'.repeat(70 * 1024) }), 'Payload too large'],
    ])('reports %s as INVALID_PAYLOAD and keeps the connection open', async (_label, frame, message) => {
      const ws = await connect('room-errors');
      const error = nextError(ws);
      ws.send(frame);

      const received = await error;
      expect(received).toEqual({ type: 'error', code: 'INVALID_PAYLOAD', message });
      expect(Object.keys(received).sort()).toEqual(['code', 'message', 'type']);
      expect(ws.readyState).toBe(WebSocket.OPEN);
      ws.close();
    });

    it('reports a binary frame as INVALID_PAYLOAD', async () => {
      const ws = await connect('room-binary');
      const error = nextError(ws);
      ws.send(Buffer.from([1, 2, 3]), { binary: true });

      expect(await error).toEqual({
        type: 'error',
        code: 'INVALID_PAYLOAD',
        message: 'Invalid message format',
      });
      ws.close();
    });

    it('never echoes client input in the error message', async () => {
      const ws = await connect('room-echo-check');
      const error = nextError(ws);
      ws.send('{"type":"<script>secret-marker</script>"');

      const received = await error;
      expect(JSON.stringify(received)).not.toContain('secret-marker');
      ws.close();
    });

    it('shares the message rate limit across connections from the same IP', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const url = `${address.replace('http://', 'ws://')}/ws/room-rate`;
      const openSocket = () =>
        new Promise<WebSocket>((resolve, reject) => {
          const socket = new WebSocket(url);
          socket.once('open', () => resolve(socket));
          socket.once('error', reject);
        });
      const [ws, peer] = await Promise.all([openSocket(), openSocket()]);
      const wsError = nextError(ws);
      const peerError = nextError(peer);

      const { maxMessages } = loadRateLimitConfig();
      for (let i = 0; i <= maxMessages; i++) {
        ws.send(JSON.stringify({ type: 'join' }));
      }

      expect(await wsError).toEqual({
        type: 'error',
        code: 'RATE_LIMITED',
        message: 'Rate limit exceeded',
      });
      expect(ws.readyState).toBe(WebSocket.OPEN);

      // Another socket from the same IP shares the exhausted message budget.
      peer.send(JSON.stringify({ type: 'join' }));
      expect(await peerError).toEqual({
        type: 'error',
        code: 'RATE_LIMITED',
        message: 'Rate limit exceeded',
      });
      expect(peer.readyState).toBe(WebSocket.OPEN);

      ws.close();
      peer.close();
    });

    it('limits new room creation per IP while allowing joins to an existing room', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const wsBase = `${address.replace('http://', 'ws://')}/ws`;
      const { createMax } = loadRateLimitConfig();
      const allowed = await Promise.all(
        Array.from(
          { length: createMax },
          (_, i) =>
            new Promise<WebSocket>((resolve, reject) => {
              const ws = new WebSocket(`${wsBase}/room-create-${i}`);
              ws.once('open', () => resolve(ws));
              ws.once('error', reject);
            }),
        ),
      );

      const existingRoomJoin = new WebSocket(`${wsBase}/room-create-0`);
      await new Promise<void>((resolve, reject) => {
        existingRoomJoin.once('open', resolve);
        existingRoomJoin.once('error', reject);
      });
      allowed.push(existingRoomJoin);

      const denied = new WebSocket(`${wsBase}/room-create-denied`);
      const error = nextError(denied);
      const closed = new Promise<{ code: number; reason: string }>((resolve) => {
        denied.once('close', (code, reason) => resolve({ code, reason: reason.toString() }));
      });

      expect(await error).toEqual({
        type: 'error',
        code: 'RATE_LIMITED',
        message: 'Rate limit exceeded',
      });
      expect(await closed).toEqual({ code: 1008, reason: 'Rate limit exceeded' });

      await Promise.all(
        allowed.map(
          (ws) =>
            new Promise<void>((resolve) => {
              ws.once('close', () => resolve());
              ws.close();
            }),
        ),
      );
    });
  });

  describe('/health telemetry (#61)', () => {
    const getHealth = async () => {
      const res = await app!.inject({ method: 'GET', url: '/health' });
      return { res, body: res.json<HealthResponse>() };
    };

    /** Poll /health until `predicate` holds (connection counts settle asynchronously). */
    const waitForHealth = async (predicate: (h: HealthResponse) => boolean) => {
      for (let i = 0; i < 50; i++) {
        const { body } = await getHealth();
        if (predicate(body)) return body;
        await new Promise((r) => setTimeout(r, 20));
      }
      throw new Error('health counts did not settle');
    };

    it('returns version, uptime and zero counts on an idle server', async () => {
      app = await buildServer();
      const { res } = await getHealth();
      const body = await waitForHealth((h) => h.activeRooms === 0 && h.totalConnections === 0);
      const { version } = JSON.parse(
        readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
      ) as { version: string };

      expect(res.statusCode).toBe(200);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(body).toEqual({
        status: 'ok',
        timestamp: expect.any(Number),
        version,
        uptimeSeconds: expect.any(Number),
        activeRooms: 0,
        totalConnections: 0,
      });
      expect(Number.isInteger(body.uptimeSeconds)).toBe(true);
      expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0);
    });

    it('counts active rooms and open connections, including roomless sockets', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const base = `${address.replace('http://', 'ws://')}/ws`;
      const open = (room: string) =>
        new Promise<WebSocket>((resolve) => {
          const ws = new WebSocket(`${base}/${room}`);
          ws.once('open', () => resolve(ws));
        });

      const sockets = await Promise.all([
        open('health-room-secret-a'),
        open('health-room-secret-a'),
        open('health-room-secret-b'),
      ]);
      await waitForHealth((h) => h.activeRooms === 2 && h.totalConnections === 3);

      // A socket that leaves its room is still an open connection.
      sockets[2].send(JSON.stringify({ type: 'leave' }));
      const afterLeave = await waitForHealth((h) => h.activeRooms === 1);
      expect(afterLeave.totalConnections).toBe(3);

      for (const ws of sockets) ws.close();
      await waitForHealth((h) => h.activeRooms === 0 && h.totalConnections === 0);
    });

    it('never exposes room IDs, IPs or payload data', async () => {
      app = await buildServer();
      const address = await app.listen({ port: 0, host: '127.0.0.1' });
      const ws = new WebSocket(`${address.replace('http://', 'ws://')}/ws/super-secret-room-id`);
      await new Promise<void>((resolve) => ws.once('open', () => resolve()));
      ws.send(JSON.stringify({ type: 'chat', data: { ciphertext: 'cGF5bG9hZA==', iv: 'aXY=' } }));
      await waitForHealth((h) => h.activeRooms >= 1);

      const { res } = await getHealth();
      expect(res.body).not.toContain('super-secret-room-id');
      expect(res.body).not.toContain('127.0.0.1');
      expect(res.body).not.toContain('cGF5bG9hZA');
      expect(Object.keys(res.json()).sort()).toEqual([
        'activeRooms',
        'status',
        'timestamp',
        'totalConnections',
        'uptimeSeconds',
        'version',
      ]);
      ws.close();
    });
  });
});
