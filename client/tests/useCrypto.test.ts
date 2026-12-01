import { webcrypto } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  deriveRoomKeyFromHash,
  deriveSharedSecret,
  exportPublicKey,
  generateRoomKey,
  type KeyPair,
} from '@chatterroom/crypto';
import {
  decryptWithKey,
  detectRoomKeyFormat,
  encryptWithKey,
  loadKeyPair,
  loadRoomKey,
  resolveRoomKey,
  type RoomKeyState,
} from '../src/hooks/useCrypto';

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

describe('detectRoomKeyFormat (#21, #60)', () => {
  it('recognises legacy 64-character hex keys in either case', () => {
    expect(detectRoomKeyFormat(HEX_KEY)).toBe('hex');
    expect(detectRoomKeyFormat(HEX_KEY.toUpperCase())).toBe('hex');
  });

  it('recognises 43-character base64url keys from generateRoomKey()', async () => {
    expect(detectRoomKeyFormat(await generateRoomKey())).toBe('base64url');
  });

  it.each([
    ['an empty hash', ''],
    ['a short word', 'hello'],
    ['63 hex characters', HEX_KEY.slice(1)],
    ['65 hex characters', HEX_KEY + 'a'],
    ['64 non-hex characters', 'z'.repeat(64)],
    ['44 base64url characters', 'A'.repeat(44)],
    ['standard base64 with + and /', '+/'.repeat(21) + 'A'],
    ['padded base64', 'A'.repeat(43) + '='],
  ])('rejects %s', (_label, hash) => {
    expect(detectRoomKeyFormat(hash)).toBeNull();
  });
});

describe('resolveRoomKey (#21, #60)', () => {
  it('keeps legacy hex links working with keys from deriveRoomKeyFromHash', async () => {
    const legacyKey = await deriveRoomKeyFromHash(HEX_KEY);
    const resolvedKey = await resolveRoomKey(HEX_KEY);
    const payload = await encryptWithKey(legacyKey, 'old link');

    expect(await decryptWithKey(resolvedKey, payload)).toBe('old link');
  });

  it('lets two participants with the same base64url link read each other', async () => {
    const roomKey = await generateRoomKey();
    const aliceKey = await resolveRoomKey(roomKey);
    const bobKey = await resolveRoomKey(roomKey);
    const payload = await encryptWithKey(aliceKey, 'Ahoy from a base64url room 🏴‍☠️');

    expect(await decryptWithKey(bobKey, payload)).toBe('Ahoy from a base64url room 🏴‍☠️');
  });

  it('gives different base64url links different keys', async () => {
    const key = await resolveRoomKey(await generateRoomKey());
    const otherKey = await resolveRoomKey(await generateRoomKey());
    const payload = await encryptWithKey(key, 'secret');

    await expect(decryptWithKey(otherKey, payload)).rejects.toThrow();
  });

  it('returns a key that cannot be exported', async () => {
    const key = await resolveRoomKey(await generateRoomKey());

    expect(key.extractable).toBe(false);
  });

  it('rejects an invalid hash without leaking it in the error message', async () => {
    const badHash = 'not-a-real-room-key';
    const error = await resolveRoomKey(badHash).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/Invalid room key/);
    expect((error as Error).message).not.toContain(badHash);
  });

  it('rejects an empty hash', async () => {
    await expect(resolveRoomKey('')).rejects.toThrow(/Invalid room key/);
  });
});

describe('loadRoomKey (#21)', () => {
  const settle = (hash: string): Promise<RoomKeyState> =>
    new Promise((resolve) => {
      loadRoomKey(hash, resolve);
    });

  it('reports a usable key and no error for a valid hash', async () => {
    const state = await settle(HEX_KEY);

    expect(state.error).toBeNull();
    expect(state.roomKey).not.toBeNull();
    const payload = await encryptWithKey(state.roomKey as CryptoKey, 'loaded');
    expect(await decryptWithKey(state.roomKey as CryptoKey, payload)).toBe('loaded');
  });

  it('reports an error and no key for an invalid hash', async () => {
    const state = await settle('hello');

    expect(state.roomKey).toBeNull();
    expect(state.error).toMatch(/Invalid room key/);
  });

  it('reports an error for an empty hash', async () => {
    const state = await settle('');

    expect(state.error).toMatch(/Invalid room key/);
  });

  it('never reports a load that was cancelled, e.g. because the hash changed', async () => {
    const staleCallback = vi.fn();
    const currentCallback = vi.fn();

    const cancel = loadRoomKey(HEX_KEY, staleCallback);
    loadRoomKey(HEX_KEY, currentCallback);
    cancel();

    // The uncancelled load finishing proves we waited long enough for both
    await vi.waitFor(() => expect(currentCallback).toHaveBeenCalledOnce());
    expect(staleCallback).not.toHaveBeenCalled();
  });

  it('never reports a cancelled load that failed', async () => {
    const staleCallback = vi.fn();
    const currentCallback = vi.fn();

    const cancel = loadRoomKey('hello', staleCallback);
    loadRoomKey('hello', currentCallback);
    cancel();

    await vi.waitFor(() => expect(currentCallback).toHaveBeenCalledOnce());
    expect(staleCallback).not.toHaveBeenCalled();
  });
});

describe('loadKeyPair (#21)', () => {
  const generate = (): Promise<KeyPair> =>
    new Promise((resolve) => {
      loadKeyPair(resolve);
    });

  it('generates a P-256 ECDH key pair', async () => {
    const { publicKey, privateKey } = await generate();

    expect(publicKey.type).toBe('public');
    expect(privateKey.type).toBe('private');
    expect(publicKey.algorithm).toMatchObject({ name: 'ECDH', namedCurve: 'P-256' });
    expect(privateKey.usages).toEqual(expect.arrayContaining(['deriveKey']));
  });

  it('generates a different key pair each time', async () => {
    const first = await exportPublicKey((await generate()).publicKey);
    const second = await exportPublicKey((await generate()).publicKey);

    expect(first.x).not.toBe(second.x);
  });

  it('gives key pairs that two participants can agree a shared key with', async () => {
    const alice = await generate();
    const bob = await generate();
    const aliceShared = await deriveSharedSecret(alice.privateKey, bob.publicKey);
    const bobShared = await deriveSharedSecret(bob.privateKey, alice.publicKey);
    const payload = await encryptWithKey(aliceShared, 'just between us');

    expect(await decryptWithKey(bobShared, payload)).toBe('just between us');
  });

  it('never reports a key pair that was cancelled, e.g. because the component unmounted', async () => {
    const staleCallback = vi.fn();
    const currentCallback = vi.fn();

    const cancel = loadKeyPair(staleCallback);
    loadKeyPair(currentCallback);
    cancel();

    // The uncancelled generation finishing proves we waited long enough for both
    await vi.waitFor(() => expect(currentCallback).toHaveBeenCalledOnce());
    expect(staleCallback).not.toHaveBeenCalled();
  });
});
