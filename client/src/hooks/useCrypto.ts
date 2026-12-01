import { useEffect, useState, useCallback } from 'react';
import {
  deriveRoomKeyFromHash,
  importRoomKey,
  generateECDHKeyPair,
  aesEncrypt,
  aesDecrypt,
  type AESEncryptedPayload,
  type KeyPair,
} from '@chatterroom/crypto';

export interface UseCryptoReturn {
  /** The room's AES-GCM key, or null until it has loaded. */
  roomKey: CryptoKey | null;
  /** Encrypt a chat message; returns a JSON-serialised encrypted payload. Throws if the room key isn't ready. */
  encryptMessage: (plaintext: string) => Promise<string>;
  /** Decrypt a JSON-serialised encrypted payload back to the chat message. Throws if the room key isn't ready. */
  decryptMessage: (payload: string) => Promise<string>;
  /** Whether the room key is loaded and messages can be encrypted. */
  isReady: boolean;
  /** Why the room key could not be loaded, or null. Never contains the key itself. */
  error: string | null;
  /**
   * This participant's ECDH (P-256) key pair, generated on mount, or null until ready.
   * Messages don't use it yet: it is here for a future key exchange between participants.
   */
  keyPair: KeyPair | null;
}

/** The room key formats that can appear in the URL hash fragment. */
export type RoomKeyFormat = 'hex' | 'base64url';

/** Legacy room links: 32 random bytes as 64 hex characters. */
const HEX_KEY_PATTERN = /^[0-9a-fA-F]{64}$/;

/** Room links from `generateRoomKey()` (#57): 32 bytes as 43 unpadded base64url characters. */
const BASE64URL_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Work out which format a room key from the URL hash is in.
 *
 * The two formats share characters (every hex digit is also valid base64url),
 * so the exact length is what tells them apart.
 *
 * @param hash - The URL hash fragment without the leading `#`
 * @returns The key format, or `null` if the hash is not a valid room key
 *
 * @example
 * ```ts
 * detectRoomKeyFormat('a1b2...'); // 'hex' for 64 hex characters
 * detectRoomKeyFormat(await generateRoomKey()); // 'base64url'
 * detectRoomKeyFormat('hello'); // null
 * ```
 */
export const detectRoomKeyFormat = (hash: string): RoomKeyFormat | null => {
  if (HEX_KEY_PATTERN.test(hash)) return 'hex';
  if (BASE64URL_KEY_PATTERN.test(hash)) return 'base64url';
  return null;
};

/**
 * Turn the room key from the URL hash into an AES-GCM CryptoKey.
 *
 * Accepts both legacy 64-character hex keys and 43-character base64url keys.
 * Everyone who opens the same link gets the same key, whichever format it uses.
 *
 * @param hash - The URL hash fragment without the leading `#`
 * @returns A non-extractable AES-GCM CryptoKey for the room
 * @throws If the hash is not a valid room key in either format
 *
 * @example
 * ```ts
 * const roomKey = await resolveRoomKey(location.hash.slice(1));
 * ```
 */
export const resolveRoomKey = async (hash: string): Promise<CryptoKey> => {
  switch (detectRoomKeyFormat(hash)) {
    case 'hex':
      return deriveRoomKeyFromHash(hash);
    case 'base64url':
      // Non-extractable, matching keys derived from hex links
      return importRoomKey(hash, false);
    default:
      // Never include the hash in the message: it is the room's secret key
      throw new Error('Invalid room key: expected 64 hex or 43 base64url characters');
  }
};

/**
 * Encrypt a plaintext string with an AES-GCM room key.
 *
 * @param key - The room's AES-GCM CryptoKey
 * @param plaintext - The message to encrypt
 * @returns A JSON-serialised {@link AESEncryptedPayload}
 *
 * @example
 * ```ts
 * const payload = await encryptWithKey(roomKey, 'Ahoy!');
 * ```
 */
export const encryptWithKey = async (key: CryptoKey, plaintext: string): Promise<string> => {
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await aesEncrypt(key, encoded);
  return JSON.stringify(encrypted);
};

/**
 * Decrypt a JSON-serialised AES-GCM payload back to plaintext.
 *
 * @param key - The same AES-GCM CryptoKey used for encryption
 * @param payload - A JSON-serialised {@link AESEncryptedPayload}
 * @returns The decrypted plaintext
 * @throws If the payload is malformed, the key is wrong, or the ciphertext was tampered with
 *
 * @example
 * ```ts
 * const plaintext = await decryptWithKey(roomKey, payload);
 * ```
 */
export const decryptWithKey = async (key: CryptoKey, payload: string): Promise<string> => {
  const parsed = JSON.parse(payload) as AESEncryptedPayload;
  const decrypted = await aesDecrypt(key, parsed);
  return new TextDecoder().decode(decrypted);
};

/** The outcome of loading a room key: either a key or an error, never both. */
export interface RoomKeyState {
  roomKey: CryptoKey | null;
  error: string | null;
}

const EMPTY_ROOM_KEY_STATE: RoomKeyState = { roomKey: null, error: null };

/**
 * Start loading the room key for a hash and report the outcome once it settles.
 *
 * Returns a cancel function. After it is called, `onSettled` is never called,
 * so a slow load for an old hash can't overwrite the key for a newer one.
 *
 * @param hash - The URL hash fragment without the leading `#`
 * @param onSettled - Receives the loaded key, or an error message
 * @returns A function that cancels the load
 *
 * @example
 * ```ts
 * useEffect(() => loadRoomKey(hash, setState), [hash]);
 * ```
 */
export const loadRoomKey = (
  hash: string,
  onSettled: (state: RoomKeyState) => void,
): (() => void) => {
  let cancelled = false;

  resolveRoomKey(hash).then(
    (roomKey) => {
      if (!cancelled) onSettled({ roomKey, error: null });
    },
    (err: unknown) => {
      if (cancelled) return;
      const message = err instanceof Error ? err.message : 'Failed to load the room key';
      onSettled({ roomKey: null, error: message });
    },
  );

  return () => {
    cancelled = true;
  };
};

/**
 * Start generating an ECDH (P-256) key pair and report it once it is ready.
 *
 * Returns a cancel function. After it is called, `onReady` is never called,
 * so an unmounted component never receives a key pair.
 *
 * @param onReady - Receives the generated key pair
 * @returns A function that cancels the generation
 *
 * @example
 * ```ts
 * useEffect(() => loadKeyPair(setKeyPair), []);
 * ```
 */
export const loadKeyPair = (onReady: (keyPair: KeyPair) => void): (() => void) => {
  let cancelled = false;

  generateECDHKeyPair().then(
    (keyPair) => {
      if (!cancelled) onReady(keyPair);
    },
    (err: unknown) => {
      // Not fatal: chat only needs the room key, so the key pair just stays null
      if (!cancelled) console.warn('Could not generate an ECDH key pair:', err);
    },
  );

  return () => {
    cancelled = true;
  };
};

/**
 * Custom hook for encrypting and decrypting chat messages using
 * a room key derived from the URL hash fragment. It also generates
 * an ECDH key pair for this participant when it mounts.
 *
 * @param hashKey - The room key from the URL hash (64-char hex or 43-char base64url)
 * @returns Crypto utilities, readiness and error state, and the ECDH key pair
 */
export const useCrypto = (hashKey: string): UseCryptoReturn => {
  const [{ roomKey, error }, setRoomKeyState] = useState<RoomKeyState>(EMPTY_ROOM_KEY_STATE);
  const [keyPair, setKeyPair] = useState<KeyPair | null>(null);

  // Once per mount: the key pair belongs to this participant, not to the room
  useEffect(() => loadKeyPair(setKeyPair), []);

  useEffect(() => {
    // A new hash is a new room: drop the old key before loading the new one
    setRoomKeyState(EMPTY_ROOM_KEY_STATE);
    // Returning the cancel function makes React ignore this load once the hash changes or we unmount
    return loadRoomKey(hashKey, setRoomKeyState);
  }, [hashKey]);

  const encryptMessage = useCallback(
    async (plaintext: string): Promise<string> => {
      if (!roomKey) throw new Error('Crypto not ready');
      return encryptWithKey(roomKey, plaintext);
    },
    [roomKey],
  );

  const decryptMessage = useCallback(
    async (payload: string): Promise<string> => {
      if (!roomKey) throw new Error('Crypto not ready');
      return decryptWithKey(roomKey, payload);
    },
    [roomKey],
  );

  return {
    roomKey,
    encryptMessage,
    decryptMessage,
    isReady: roomKey !== null,
    error,
    keyPair,
  };
};
