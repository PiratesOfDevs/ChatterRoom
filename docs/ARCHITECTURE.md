# System Architecture

## Architecture Overview

ChatterRoom is a distributed client-server application optimized for zero persistence and zero-knowledge message relaying.

```
[Client A (Browser)] <== WebSocket (Encrypted Payloads) ==> [Relay Server] <== WebSocket ==> [Client B (Browser)]
   |                                                                                               |
Web Crypto (AES-GCM)                                                                          Web Crypto (AES-GCM)
Key from URL Hash (#)                                                                         Key from URL Hash (#)
```

## System Components

1. **Client (`/client`)**:
   - Single Page Application built on React, Vite, and Tailwind CSS.
   - Manages WebSocket lifecycle, local room state, and user interactions.
   - Extracts key from `window.location.hash`, keeping it isolated from network requests.
   - Encrypts messages with AES-256-GCM before transport; decrypts incoming payloads before UI rendering.

2. **Server (`/server`)**:
   - Fastify HTTP and WebSocket (`ws`) service.
   - In-memory `RoomManager` mapping `roomId -> { clients: Set<WebSocket>, lastActivity }`.
   - Dispatches incoming encrypted payloads to active room peers.
   - Destroys room state instantly when member count reaches zero.
   - Caps each room at `MAX_ROOM_PARTICIPANTS` (default 50). The check runs before a join, both on connect and on a `join` message after `leave`.
   - Idle reaper: a timer sweeps rooms and destroys any with no activity for `ROOM_IDLE_TTL_MS` (default 5 min). Activity is a valid message or a heartbeat pong from any member, so rooms with live clients are never reaped.

### WebSocket close codes

| Code | Reason | Client behaviour |
|---|---|---|
| `4000` | Missing room ID | Stop reconnecting; show "invalid room" |
| `4001` | Room is full | Stop reconnecting; show "room is full" |
| `4002` | Room closed for inactivity | Stop reconnecting; show "room closed" (reconnecting would recreate the room) |

Any other close code (network drop, server restart) triggers the client's exponential-backoff reconnect.

3. **Crypto Layer (`/packages/crypto`)**:
   - Standalone library wrapping standard Web Crypto API calls.
   - Key generation, ECDH P-256 derivation, and AES-256-GCM encryption/decryption routines.

## Threat Boundary

- **Trusted**: Local browser execution context.
- **Untrusted**: Network transport, WebSocket relay server, external proxies.
- **Data Protection**: Confidentiality and integrity guaranteed via AES-256-GCM authenticated encryption. The server has no visibility into message plaintext.
