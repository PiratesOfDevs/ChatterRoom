import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Terminal statuses: the server closed the connection on purpose and
 * reconnecting would not help (or would recreate a reaped room).
 */
export type TerminalStatus = 'invalid-room' | 'room-full' | 'room-closed';

/** WebSocket connection status. */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error' | TerminalStatus;

export interface UseWebSocketReturn {
  /** Send a string message over the WebSocket. */
  sendMessage: (data: string) => void;
  /** Current connection status. */
  connectionStatus: ConnectionStatus;
  /** The last message received from the server. */
  lastMessage: string | null;
}

/** Application close codes sent by the relay (mirrors server/src/websocket/close-codes.ts). */
export const CLOSE_CODES = {
  MISSING_ROOM_ID: 4000,
  ROOM_FULL: 4001,
  ROOM_IDLE: 4002,
} as const;

/**
 * Map a close code to a terminal status, or null if the client should reconnect.
 */
export const getTerminalStatus = (code: number): TerminalStatus | null => {
  switch (code) {
    case CLOSE_CODES.MISSING_ROOM_ID:
      return 'invalid-room';
    case CLOSE_CODES.ROOM_FULL:
      return 'room-full';
    case CLOSE_CODES.ROOM_IDLE:
      return 'room-closed';
    default:
      return null;
  }
};

/** Whether a status means the connection ended for good. */
export const isTerminalStatus = (status: ConnectionStatus): status is TerminalStatus =>
  status === 'invalid-room' || status === 'room-full' || status === 'room-closed';

const MAX_RECONNECT_DELAY_MS = 30_000;
const BASE_RECONNECT_DELAY_MS = 1_000;

/**
 * Build the WebSocket URL for a given room ID and browser location.
 */
export const buildWebSocketUrl = (
  roomId: string,
  location: Pick<Location, 'protocol' | 'host'>,
): string => {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${location.host}/ws/${encodeURIComponent(roomId)}`;
};

/**
 * Compute exponential backoff delay in milliseconds for reconnection attempts.
 */
export const getReconnectDelay = (attempt: number): number => {
  return Math.min(BASE_RECONNECT_DELAY_MS * 2 ** Math.max(0, attempt), MAX_RECONNECT_DELAY_MS);
};

/**
 * Custom hook that manages a WebSocket connection to a chat room
 * with automatic exponential-backoff reconnection. It does not reconnect
 * after a terminal close code (4000 invalid room, 4001 room full,
 * 4002 room closed for inactivity).
 *
 * @param roomId - The room identifier to connect to
 * @returns WebSocket controls and state
 */
export const useWebSocket = (roomId: string): UseWebSocketReturn => {
  const wsRef = useRef<WebSocket | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;

    let isUnmounted = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (isUnmounted) return;
      const wsUrl = buildWebSocketUrl(roomId, window.location);

      setConnectionStatus('connecting');
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setConnectionStatus('connected');
      };
      ws.onmessage = (event) => setLastMessage(event.data as string);
      ws.onerror = () => setConnectionStatus('error');
      ws.onclose = (event: CloseEvent) => {
        if (isUnmounted) {
          setConnectionStatus('disconnected');
          return;
        }
        const terminal = getTerminalStatus(event.code);
        if (terminal) {
          setConnectionStatus(terminal);
          return;
        }
        setConnectionStatus('disconnected');
        const delay = getReconnectDelay(attempt++);
        reconnectTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimer !== undefined) {
        clearTimeout(reconnectTimer);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [roomId]);

  const sendMessage = useCallback((data: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    }
  }, []);

  return { sendMessage, connectionStatus, lastMessage };
};
