import type { WebSocket } from 'ws';
import type { FastifyRequest } from 'fastify';
import { RoomManager } from './room-manager.js';
import {
  checkRateLimit,
  checkRoomCreateLimit,
} from '../middleware/rate-limiter.js';
import { logger } from '../utils/logger.js';
import { startHeartbeat } from './heartbeat.js';
import { validateIncoming, type ClientMessage, type ValidationErrorCode } from './validator.js';
import { CLOSE_CODES, CLOSE_REASONS } from './close-codes.js';
import { ERROR_CODES, sendError } from './errors.js';
import { loadRoomLimits } from '../config.js';
import { roomTag } from '../utils/log-safe.js';

/** Process-wide room registry. Limits come from MAX_ROOM_PARTICIPANTS / ROOM_IDLE_TTL_MS. */
export const roomManager = new RoomManager(loadRoomLimits());
const leftSockets = new WeakSet<WebSocket>();

/**
 * The specific reason for each validation failure. All of them are reported
 * to the client as code INVALID_PAYLOAD; the reason goes in `message`.
 * Never includes client input.
 */
const VALIDATION_MESSAGES: Record<ValidationErrorCode, string> = {
  INVALID_JSON: 'Malformed JSON',
  INVALID_SHAPE: 'Invalid message format',
  PAYLOAD_TOO_LARGE: 'Payload too large',
};

/** Tell the client the room is full, then close with 4001. */
const rejectFullRoom = (socket: WebSocket): void => {
  sendError(socket, ERROR_CODES.ROOM_FULL);
  socket.close(CLOSE_CODES.ROOM_FULL, CLOSE_REASONS[CLOSE_CODES.ROOM_FULL]);
};

/**
 * Handle a new WebSocket connection.
 *
 * @param socket - The WebSocket connection
 * @param req - The originating Fastify request
 */
export const handleWebSocketConnection = (socket: WebSocket, req: FastifyRequest): void => {
  const paramRoomId = (req.params as { roomId?: string } | undefined)?.roomId;
  const url = new URL(req.url, 'http://localhost');
  const roomId = paramRoomId || url.searchParams.get('room');
  // Used only for rate limiting. Never logged or exposed (issue #61).
  const clientIp = req.ip;

  if (!roomId) {
    socket.close(CLOSE_CODES.MISSING_ROOM_ID, CLOSE_REASONS[CLOSE_CODES.MISSING_ROOM_ID]);
    return;
  }

  // Charge the IP budget only when this connection would create a new room.
  if (roomManager.getRoomSize(roomId) === 0 && !checkRoomCreateLimit(clientIp)) {
    if (socket.readyState === socket.OPEN) {
      sendError(socket, ERROR_CODES.RATE_LIMITED);
    }
    socket.close(CLOSE_CODES.POLICY_VIOLATION, 'Rate limit exceeded');
    return;
}
  // Enforce the room capacity before anything else is set up for this socket.
  if (roomManager.joinRoom(roomId, socket) === 'full') {
    logger.warn(`Rejected connection to full ${roomTag(roomId)}`);
    rejectFullRoom(socket);
    return;
  }
  logger.info(`Client connected to ${roomTag(roomId)}`);

  // A pong from any member counts as room activity, so live rooms are never reaped.
  startHeartbeat(socket, () => touchIfMember(roomId, socket));

  socket.on('message', (raw: Buffer, isBinary: boolean) => {
    if (!checkRateLimit(clientIp)) {
      sendError(socket, ERROR_CODES.RATE_LIMITED);
      return;
    }

    // Validate size, JSON and exact shape before anything is relayed
    const result = validateIncoming(raw, isBinary);
    if (!result.ok) {
      sendError(socket, ERROR_CODES.INVALID_PAYLOAD, VALIDATION_MESSAGES[result.code]);
      return;
    }

    touchIfMember(roomId, socket);
    onMessage(roomId, socket, result.message);
  });

  socket.on('close', () => {
    onClose(roomId, socket);
  });

  socket.on('error', (err) => {
    logger.error(`WebSocket error in ${roomTag(roomId)}: ${err.message}`);
  });
};

/** Mark the room active, but only on behalf of a current member. */
const touchIfMember = (roomId: string, socket: WebSocket): void => {
  if (roomManager.isClientInRoom(roomId, socket)) roomManager.touch(roomId);
};

/**
 * Handle a validated message from a client.
 *
 * @param roomId - The room the message was sent in
 * @param sender - The sending WebSocket
 * @param message - The validated message
 */
export const onMessage = (roomId: string, sender: WebSocket, message: ClientMessage): void => {
  switch (message.type) {
    case 'join':
      if (!roomManager.isClientInRoom(roomId, sender)) {
        // Re-join after 'leave' is capped too, so leave + join can't bypass the limit.
        if (roomManager.joinRoom(roomId, sender) === 'full') {
          rejectFullRoom(sender);
          return;
        }
        leftSockets.delete(sender);
      }
      roomManager.broadcastToRoom(roomId, JSON.stringify(message), sender);
      break;
    case 'message':
    case 'key-exchange':
      // Relay encrypted payloads and key material without inspecting or storing them.
      roomManager.broadcastToRoom(roomId, JSON.stringify(message), sender);
      break;
    case 'leave':
      if (!leftSockets.has(sender)) {
        leftSockets.add(sender);
        roomManager.leaveRoom(roomId, sender);
        roomManager.broadcastToRoom(roomId, JSON.stringify(message), sender);
      }
      break;
    case 'chat':
      // Backward-compatible alias for the original chat message protocol.
      roomManager.broadcastToRoom(roomId, JSON.stringify(message), sender);
      break;
    default: {
      const unreachable: never = message;
      void unreachable;
    }
  }
};

/**
 * Handle a client disconnecting from a room.
 *
 * @param roomId - The room the client was in
 * @param socket - The disconnecting WebSocket
 */
export const onClose = (roomId: string, socket: WebSocket): void => {
  logger.info(`Client disconnected from ${roomTag(roomId)}`);
  if (!leftSockets.has(socket)) {
    roomManager.leaveRoom(roomId, socket);
  }
  leftSockets.delete(socket);
};