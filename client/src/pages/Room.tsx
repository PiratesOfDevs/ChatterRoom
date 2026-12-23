import React, { useEffect, useRef, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ChatWindow } from '../components/ChatWindow';
import { MessageInput } from '../components/MessageInput';
import { RoomHeader } from '../components/RoomHeader';
import { observeChatViewport } from '../lib/chatViewport.js';
import { useWebSocket, isTerminalStatus, type TerminalStatus } from '../hooks/useWebSocket';
import { useCrypto } from '../hooks/useCrypto';
import { useRoom } from '../hooks/useRoom';
import { loadSoundEnabled, playMessageSound, saveSoundEnabled } from '../lib/sound';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/i18n';

/** What to tell the user when the server ends the connection for good (translation keys, #25). */
const TERMINAL_NOTICES: Record<TerminalStatus, TranslationKey> = {
  'invalid-room': 'invalidRoomNotice',
  'room-full': 'roomFullNotice',
  'room-closed': 'roomClosedNotice',
};

interface ServerMessage {
  type: string;
  data?: unknown;
}

/**
 * Chat room page.
 * Extracts the room ID from the URL path and the encryption key from the
 * URL hash fragment, then initialises WebSocket and crypto hooks.
 */
export const Room: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    return observeChatViewport(document.documentElement.style, window);
  }, []);

  // The key lives in the hash fragment so it's never sent to the server
  const encryptionKey = location.hash.slice(1);

  const {
    encryptMessage,
    decryptMessage,
    isReady: cryptoReady,
    error: cryptoError,
  } = useCrypto(encryptionKey);
  const { sendMessage, connectionStatus, lastMessage } = useWebSocket(roomId ?? '');
  const { messages, userCount, addMessage, setUserCount, clearMessages } = useRoom();
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  // Mirror the toggle in a ref so the incoming-message effect can read the
  // latest choice without re-running (and re-processing `lastMessage`) on toggle.
  const soundEnabledRef = useRef(soundEnabled);
  const { t } = useLanguage();
  // Latest translator for use inside async/effect callbacks, so switching
  // language never re-runs those effects (which would duplicate notices).
  const tRef = useRef(t);
  tRef.current = t;
  const settledUserCountRef = useRef<number | null>(null);
  const systemNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    settledUserCountRef.current = null;
    if (systemNoticeTimerRef.current) {
      clearTimeout(systemNoticeTimerRef.current);
      systemNoticeTimerRef.current = null;
    }
    return () => {
      if (systemNoticeTimerRef.current) {
        clearTimeout(systemNoticeTimerRef.current);
        systemNoticeTimerRef.current = null;
      }
    };
  }, [roomId]);

  useEffect(() => {
    if (!lastMessage) return;

    let cancelled = false;
    const handleIncoming = async () => {
      try {
        const parsed = JSON.parse(lastMessage) as ServerMessage;
        if (parsed.type === 'room_info' && parsed.data && typeof parsed.data === 'object') {
          const count = (parsed.data as { userCount?: unknown }).userCount;
          if (typeof count === 'number') {
            setUserCount(count);

            if (settledUserCountRef.current === null) {
              settledUserCountRef.current = count;
              return;
            }

            if (systemNoticeTimerRef.current) {
              clearTimeout(systemNoticeTimerRef.current);
            }

            // Debounce join/leave notices to ignore rapid StrictMode / reconnect churn
            systemNoticeTimerRef.current = setTimeout(() => {
              const settled = settledUserCountRef.current;
              if (settled !== null && count !== settled) {
                addMessage({
                  id: crypto.randomUUID(),
                  sender: 'System',
                  content: tRef.current(count > settled ? 'userJoined' : 'userLeft'),
                  timestamp: Date.now(),
                  isMine: false,
                  type: 'system',
                });
                settledUserCountRef.current = count;
              }
              systemNoticeTimerRef.current = null;
            }, 300);
          }
          return;
        }

        if (parsed.type === 'chat' && typeof parsed.data === 'string' && cryptoReady) {
          const plaintext = await decryptMessage(parsed.data);
          if (!cancelled) {
            addMessage({
              id: crypto.randomUUID(),
              sender: 'Peer',
              content: plaintext,
              timestamp: Date.now(),
              isMine: false,
            });
            playMessageSound('received', { enabled: soundEnabledRef.current });
          }
        }
      } catch {
        // Ignore malformed or undecryptable payloads
      }
    };

    void handleIncoming();
    return () => {
      cancelled = true;
    };
  }, [lastMessage, cryptoReady, decryptMessage, addMessage, setUserCount]);

  // Explain a terminal disconnect (room full / closed for inactivity) once.
  useEffect(() => {
    if (!isTerminalStatus(connectionStatus)) return;
    addMessage({
      id: crypto.randomUUID(),
      sender: 'System',
      content: tRef.current(TERMINAL_NOTICES[connectionStatus]),
      timestamp: Date.now(),
      isMine: false,
      type: 'system',
    });
  }, [connectionStatus, addMessage]);

  const handleSend = async (plaintext: string) => {
    if (!cryptoReady) return;
    const encrypted = await encryptMessage(plaintext);
    sendMessage(JSON.stringify({ type: 'chat', data: encrypted }));
    addMessage({
      id: crypto.randomUUID(),
      sender: 'You',
      content: plaintext,
      timestamp: Date.now(),
      isMine: true,
    });
    playMessageSound('sent', { enabled: soundEnabledRef.current });
  };

  const handleToggleSound = () => {
    const next = !soundEnabledRef.current;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    saveSoundEnabled(next);
  };

  const handleLeave = () => {
    clearMessages();
    navigate('/');
  };

  if (!roomId || !encryptionKey || cryptoError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
        <p className="text-red-400">{t('invalidRoomLink')}</p>
      </div>
    );
  }
  

  return (
    <div className="chat-room flex min-h-screen flex-col bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-[#0B111A] dark:text-slate-100">
        <RoomHeader
          roomId={roomId}
          userCount={userCount}
          isEncrypted={cryptoReady}
          onLeave={handleLeave}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />
        <ChatWindow messages={messages} />
        <MessageInput
          onSend={handleSend}
          disabled={connectionStatus !== 'connected' || !cryptoReady}
          isEncrypted={cryptoReady}
        />
    </div>  );
};
