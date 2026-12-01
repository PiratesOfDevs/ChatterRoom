import { useEffect, useState, useCallback } from 'react';
import { deriveRoomKeyFromHash, aesEncrypt, aesDecrypt, type AESEncryptedPayload } from '@chatterroom/crypto';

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
 * @param hashKey - The hex-encoded key from the URL hash
 * @returns Crypto utilities and readiness state
 */
export const useCrypto = (hashKey: string): UseCryptoReturn => {
  const [keys, setKeys] = useState<CryptoKey | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!hashKey) return;

    const init = async () => {
      try {
        const roomKey = await deriveRoomKeyFromHash(hashKey);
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
