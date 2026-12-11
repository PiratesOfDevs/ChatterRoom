import { webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createRoomPath } from '../src/pages/Home';
import {
  decryptWithKey,
  detectRoomKeyFormat,
  encryptWithKey,
  resolveRoomKey,
} from '../src/hooks/useCrypto';

// CI runs Node 18, which has no global `crypto`
if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
}

const ROOM_PATH_PATTERN = /^\/room\/[0-9a-f]{16}#[A-Za-z0-9_-]{43}$/;
const HEX_KEY = '0123456789abcdef'.repeat(4); // legacy 64-char hex link

describe('createRoomPath (#60)', () => {
  it('creates a room path with a 43-character base64url key in the hash', async () => {
    const path = await createRoomPath();

    expect(path).toMatch(ROOM_PATH_PATTERN);
    expect(detectRoomKeyFormat(path.split('#')[1])).toBe('base64url');
  });

  it('creates a fresh room and key on every call', async () => {
    const first = await createRoomPath();
    const second = await createRoomPath();

    expect(first).not.toBe(second);
    expect(first.split('#')[1]).not.toBe(second.split('#')[1]);
  });

  it('lets two participants who open the same new base64url link read each other', async () => {
    const hash = (await createRoomPath()).split('#')[1];
    const aliceKey = await resolveRoomKey(hash);
    const bobKey = await resolveRoomKey(hash);

    const payload = await encryptWithKey(aliceKey, 'Ahoy from a base64url room 🏴‍☠️');

    expect(await decryptWithKey(bobKey, payload)).toBe('Ahoy from a base64url room 🏴‍☠️');
  });

  it('still lets participants who open a legacy 64-char hex link read each other', async () => {
    const aliceKey = await resolveRoomKey(HEX_KEY);
    const bobKey = await resolveRoomKey(HEX_KEY);

    const payload = await encryptWithKey(aliceKey, 'Ahoy from a legacy hex room 🏴‍☠️');

    expect(await decryptWithKey(bobKey, payload)).toBe('Ahoy from a legacy hex room 🏴‍☠️');
  });
});
