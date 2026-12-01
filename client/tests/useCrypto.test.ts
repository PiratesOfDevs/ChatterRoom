import { webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { deriveRoomKeyFromHash } from '@chatterroom/crypto';
import { decryptWithKey, encryptWithKey } from '../src/hooks/useCrypto';

// CI runs Node 18, which has no global `crypto`
if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
}

const HEX_KEY = '0123456789abcdef'.repeat(4); // 64 hex chars = 32 bytes
const OTHER_HEX_KEY = 'fedcba9876543210'.repeat(4);

describe('useCrypto helpers (#21)', () => {
  it('decrypts what it encrypted', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const payload = await encryptWithKey(key, 'Ahoy 🏴‍☠️');

    expect(await decryptWithKey(key, payload)).toBe('Ahoy 🏴‍☠️');
  });

  it('round-trips an empty string', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const payload = await encryptWithKey(key, '');

    expect(await decryptWithKey(key, payload)).toBe('');
  });

  it('produces a JSON payload with string ciphertext and iv', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const parsed = JSON.parse(await encryptWithKey(key, 'hello')) as Record<string, unknown>;

    expect(typeof parsed.ciphertext).toBe('string');
    expect(typeof parsed.iv).toBe('string');
    expect(parsed.ciphertext).not.toContain('hello');
  });

  it('uses a fresh IV so the same plaintext encrypts differently each time', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const first = JSON.parse(await encryptWithKey(key, 'same message')) as { iv: string; ciphertext: string };
    const second = JSON.parse(await encryptWithKey(key, 'same message')) as { iv: string; ciphertext: string };

    expect(first.iv).not.toBe(second.iv);
    expect(first.ciphertext).not.toBe(second.ciphertext);
  });

  it('lets two participants with the same room link read each other', async () => {
    const aliceKey = await deriveRoomKeyFromHash(HEX_KEY);
    const bobKey = await deriveRoomKeyFromHash(HEX_KEY);
    const payload = await encryptWithKey(aliceKey, 'from Alice');

    expect(await decryptWithKey(bobKey, payload)).toBe('from Alice');
  });

  it('fails to decrypt with a different room key', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const otherKey = await deriveRoomKeyFromHash(OTHER_HEX_KEY);
    const payload = await encryptWithKey(key, 'secret');

    await expect(decryptWithKey(otherKey, payload)).rejects.toThrow();
  });

  it('fails to decrypt a tampered ciphertext', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);
    const parsed = JSON.parse(await encryptWithKey(key, 'secret')) as { iv: string; ciphertext: string };
    const firstChar = parsed.ciphertext[0] === 'A' ? 'B' : 'A';
    const tampered = JSON.stringify({ ...parsed, ciphertext: firstChar + parsed.ciphertext.slice(1) });

    await expect(decryptWithKey(key, tampered)).rejects.toThrow();
  });

  it('rejects a payload that is not JSON', async () => {
    const key = await deriveRoomKeyFromHash(HEX_KEY);

    await expect(decryptWithKey(key, 'not json')).rejects.toThrow();
  });
});
