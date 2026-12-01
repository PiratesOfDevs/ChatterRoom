import { useEffect, useState, useCallback } from 'react';
import {
  deriveRoomKeyFromHash,
  importRoomKey,
  aesEncrypt,
  aesDecrypt,
  type AESEncryptedPayload,
} from '@chatterroom/crypto';

export interface UseCryptoReturn {
  /** The derived CryptoKey, or null if not yet ready. */
  keys: CryptoKey | null;
  /** Encrypt a plaintext string; returns a JSON-serialised encrypted payload. */
  encrypt: (plaintext: string) => Promise<string>;
  /** Decrypt a JSON-serialised encrypted payload back to plaintext. */
  decrypt: (payload: string) => Promise<string>;
  /** Whether the crypto module has initialised successfully. */
  isReady: boolean;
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

/**
 * Custom hook for encrypting and decrypting chat messages using
 * a room key derived from the URL hash fragment.
 *
 * @param hashKey - The room key from the URL hash (64-char hex or 43-char base64url)
 * @returns Crypto utilities and readiness state
 */
export const useCrypto = (hashKey: string): UseCryptoReturn => {
  const [keys, setKeys] = useState<CryptoKey | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!hashKey) return;

    const init = async () => {
      try {
        const roomKey = await resolveRoomKey(hashKey);
        setKeys(roomKey);
        setIsReady(true);
      } catch (err) {
        console.error('Failed to derive room key:', err);
      }
    };

    void init();
  }, [hashKey]);

  const encrypt = useCallback(
    async (plaintext: string): Promise<string> => {
      if (!keys) throw new Error('Crypto not ready');
      return encryptWithKey(keys, plaintext);
    },
    [keys],
  );

  const decrypt = useCallback(
    async (payload: string): Promise<string> => {
      if (!keys) throw new Error('Crypto not ready');
      return decryptWithKey(keys, payload);
    },
    [keys],
  );

  return { keys, encrypt, decrypt, isReady };
};
