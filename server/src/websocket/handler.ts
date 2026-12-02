import type { WebSocket } from 'ws';
import type { FastifyRequest } from 'fastify';
import { RoomManager } from './room-manager.js';
import { checkRateLimit } from '../middleware/rate-limiter.js';
import { logger } from '../utils/logger.js';
import { startHeartbeat } from './heartbeat.js';
import { validateIncoming, type ClientMessage, type ValidationErrorCode } from './validator.js';
import { CLOSE_CODES, CLOSE_REASONS } from './close-codes.js';
import { loadRoomLimits } from '../config.js';

/** Process-wide room registry. Limits come from MAX_ROOM_PARTICIPANTS / ROOM_IDLE_TTL_MS. */
export const roomManager = new RoomManager(loadRoomLimits());
const leftSockets = new WeakSet<WebSocket>();

/** Human-readable text for each validation error. Never includes client input. */
const ERROR_MESSAGES: Record<ValidationErrorCode, string> = {
  INVALID_JSON: 'Malformed JSON',
  INVALID_SHAPE: 'Invalid message format',
  PAYLOAD_TOO_LARGE: 'Payload too large',
};

const sendError = (socket: WebSocket, message: string, code?: ValidationErrorCode): void => {
  if (socket.readyState === socket.OPEN) {
    const frame =
      code === undefined
        ? { type: 'error', data: message }
        : { type: 'error', code, data: message };
    socket.send(JSON.stringify(frame));
  }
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
  const clientIp = req.ip;

  if (!roomId) {
    socket.close(CLOSE_CODES.MISSING_ROOM_ID, CLOSE_REASONS[CLOSE_CODES.MISSING_ROOM_ID]);
    return;
  }

  // Enforce the room capacity before anything else is set up for this socket.
  if (roomManager.joinRoom(roomId, socket) === 'full') {
    logger.warn(`Rejected connection to full room ${roomId} from ${clientIp}`);
    socket.close(CLOSE_CODES.ROOM_FULL, CLOSE_REASONS[CLOSE_CODES.ROOM_FULL]);
    return;
  }
  logger.info(`Client connected to room ${roomId} from ${clientIp}`);

  // A pong from any member counts as room activity, so live rooms are never reaped.
  startHeartbeat(socket, () => touchIfMember(roomId, socket));

  socket.on('message', (raw: Buffer, isBinary: boolean) => {
    // Rate limiting
    if (!checkRateLimit(clientIp)) {
      sendError(socket, 'Rate limit exceeded');
      return;
    }

    // Validate size, JSON and exact shape before anything is relayed
    const result = validateIncoming(raw, isBinary);
    if (!result.ok) {
      sendError(socket, ERROR_MESSAGES[result.code], result.code);
      return;
    }

    touchIfMember(roomId, socket);
    onMessage(roomId, socket, result.message);
  });

  socket.on('close', () => {
    onClose(roomId, socket);
  });

  socket.on('error', (err) => {
    logger.error(`WebSocket error in room ${roomId}:`, err);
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
          sender.close(CLOSE_CODES.ROOM_FULL, CLOSE_REASONS[CLOSE_CODES.ROOM_FULL]);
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
  logger.info(`Client disconnected from room ${roomId}`);
  if (!leftSockets.has(socket)) {
    roomManager.leaveRoom(roomId, socket);
  }
  leftSockets.delete(socket);
};