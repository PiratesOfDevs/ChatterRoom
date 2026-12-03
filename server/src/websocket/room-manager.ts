import type { WebSocket } from 'ws';
import { logger } from '../utils/logger.js';
import { roomTag } from '../utils/log-safe.js';
import { DEFAULT_MAX_ROOM_PARTICIPANTS, DEFAULT_ROOM_IDLE_TTL_MS } from '../config.js';
import { CLOSE_CODES, CLOSE_REASONS } from './close-codes.js';

export interface RoomManagerOptions {
  /** Maximum sockets per room. Default 50. */
  maxParticipants: number;
  /** Milliseconds without activity before a room is reaped. Default 5 minutes. */
  idleTtlMs: number;
  /** Clock, injectable for tests. Default `Date.now`. */
  now: () => number;
}

/** Outcome of a join attempt. */
export type JoinResult = 'joined' | 'already-joined' | 'full';

interface Room {
  clients: Set<WebSocket>;
  /** Last time a member sent a valid message or answered a heartbeat ping. */
  lastActivity: number;
}

/** Longest gap between reaper sweeps, so a reap happens at most this long after the TTL. */
const MAX_SWEEP_INTERVAL_MS = 60_000;

/**
 * In-memory manager for chat rooms.
 * Rooms are created on first join and destroyed when the last user leaves,
 * or by the idle reaper after `idleTtlMs` without any activity.
 * Each room holds at most `maxParticipants` sockets.
 */
export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private readonly maxParticipants: number;
  private readonly idleTtlMs: number;
  private readonly now: () => number;
  private reaperTimer: NodeJS.Timeout | undefined;

  constructor(options: Partial<RoomManagerOptions> = {}) {
    this.maxParticipants = options.maxParticipants ?? DEFAULT_MAX_ROOM_PARTICIPANTS;
    this.idleTtlMs = options.idleTtlMs ?? DEFAULT_ROOM_IDLE_TTL_MS;
    this.now = options.now ?? Date.now;
  }

  /**
   * Whether a client may join a room: it is already a member, or the room
   * has fewer than `maxParticipants` members.
   */
  canJoin(roomId: string, client: WebSocket): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return this.maxParticipants > 0;
    return room.clients.has(client) || room.clients.size < this.maxParticipants;
  }

  /**
   * Add a client to a room, creating it if necessary.
   * Refuses (returns 'full') when the room is at capacity; the caller decides
   * how to reject the socket.
   *
   * @param roomId - The room to join
   * @param client - The WebSocket client
   */
  createOrJoin(roomId: string, client: WebSocket): JoinResult {
    let room = this.rooms.get(roomId);
    if (room?.clients.has(client)) return 'already-joined';
    if (!this.canJoin(roomId, client)) {
      logger.warn(`${roomTag(roomId)} is full (${this.maxParticipants}); join refused`);
      return 'full';
    }

    if (!room) {
      room = { clients: new Set(), lastActivity: this.now() };
      this.rooms.set(roomId, room);
      logger.info(`${roomTag(roomId)} created`);
    }

    room.clients.add(client);
    room.lastActivity = this.now();
    logger.info(`Client joined ${roomTag(roomId)} (${room.clients.size} users)`);
    return 'joined';
  }

  /**
   * Remove a client from a room. Destroys the room if empty.
   *
   * @param roomId - The room to leave
   * @param client - The WebSocket client
   */
  leave(roomId: string, client: WebSocket): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.clients.delete(client);
    logger.info(`Client left ${roomTag(roomId)} (${room.clients.size} users remaining)`);

    if (room.clients.size === 0) {
      this.rooms.delete(roomId);
      logger.info(`${roomTag(roomId)} destroyed`);
    }
  }

  /**
   * Record activity in a room (a valid message or a heartbeat pong), which
   * postpones idle reaping. No-op for unknown rooms.
   */
  touch(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) room.lastActivity = this.now();
  }

  /**
   * Broadcast a message to room clients, excluding the sender.
   *
   * @param roomId - The room to broadcast in
   * @param message - The serialised message string
   * @param sender - Optional WebSocket to exclude from the broadcast
   */
  broadcast(roomId: string, message: string, sender?: WebSocket): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    for (const client of room.clients) {
      if (client !== sender && client.readyState === 1 /* WebSocket.OPEN */) {
        client.send(message);
      }
    }
  }

  /**
   * Return the number of clients in a room.
   *
   * @param roomId - The room to inspect
   */
  getRoomSize(roomId: string): number {
    return this.rooms.get(roomId)?.clients.size ?? 0;
  }

  /** Number of rooms currently held in memory. */
  getRoomCount(): number {
    return this.rooms.size;
  }

  /**
   * Check whether a client is already in a room.
   */
  isClientInRoom(roomId: string, client: WebSocket): boolean {
    return this.rooms.get(roomId)?.clients.has(client) ?? false;
  }

  /**
   * Add a client to a room and notify existing room members of the new count.
   * Nothing is broadcast when the join is refused or the client was already a member.
   */
  joinRoom(roomId: string, client: WebSocket): JoinResult {
    const result = this.createOrJoin(roomId, client);
    if (result === 'joined') this.broadcastRoomInfo(roomId);
    return result;
  }

  /**
   * Remove a client from a room and notify remaining members of the new count.
   */
  leaveRoom(roomId: string, client: WebSocket): void {
    this.leave(roomId, client);
    this.broadcastRoomInfo(roomId);
  }

  /**
   * Broadcast a message to a room, optionally excluding a client.
   */
  broadcastToRoom(roomId: string, message: string, exclude?: WebSocket): void {
    this.broadcast(roomId, message, exclude);
  }

  /**
   * Destroy every room that has been idle for longer than `idleTtlMs`, or
   * that is empty. Sockets in a reaped room are closed with code 4002.
   * The room is removed before its sockets close, so the resulting
   * `close` -> `leaveRoom()` calls find nothing to do.
   *
   * @returns The ids of the rooms that were reaped
   */
  sweepIdleRooms(): string[] {
    const now = this.now();
    const reaped: string[] = [];

    for (const [roomId, room] of this.rooms) {
      const idleMs = now - room.lastActivity;
      if (room.clients.size > 0 && idleMs <= this.idleTtlMs) continue;

      this.rooms.delete(roomId);
      reaped.push(roomId);
      logger.info(`${roomTag(roomId)} reaped after ${idleMs} ms idle (${room.clients.size} sockets)`);

      for (const client of room.clients) {
        try {
          if (client.readyState === 1 /* WebSocket.OPEN */) {
            client.close(CLOSE_CODES.ROOM_IDLE, CLOSE_REASONS[CLOSE_CODES.ROOM_IDLE]);
          } else {
            client.terminate();
          }
        } catch (err) {
          logger.error(`Failed to close socket while reaping ${roomTag(roomId)}:`, err);
        }
      }
    }

    return reaped;
  }

  /**
   * Start sweeping for idle rooms every `min(idleTtlMs / 2, 60 s)`.
   * The timer is unref'd so it never keeps the process alive. Idempotent.
   */
  startReaper(): void {
    if (this.reaperTimer) return;
    const intervalMs = Math.max(1, Math.min(Math.floor(this.idleTtlMs / 2), MAX_SWEEP_INTERVAL_MS));
    this.reaperTimer = setInterval(() => this.sweepIdleRooms(), intervalMs);
    this.reaperTimer.unref();
  }

  /** Stop the idle reaper. Safe to call when it is not running. */
  stopReaper(): void {
    clearInterval(this.reaperTimer);
    this.reaperTimer = undefined;
  }

  private broadcastRoomInfo(roomId: string): void {
    const userCount = this.getRoomSize(roomId);
    if (userCount === 0) return;

    this.broadcast(
      roomId,
      JSON.stringify({
        type: 'room_info',
        data: { userCount },
      }),
    );
  }
}
