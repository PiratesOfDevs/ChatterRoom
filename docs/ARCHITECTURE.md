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

### WebSocket error frames

Recoverable problems are reported with a structured frame, and clients should branch on `code`, never on `message`:

```json
{ "type": "error", "code": "INVALID_PAYLOAD", "message": "Malformed JSON" }
```

| `code` | When | Connection |
|---|---|---|
| `INVALID_PAYLOAD` | Malformed JSON, wrong shape or unknown type, binary frame, or frame > 64 KB. `message` gives the specific reason. | Stays open |
| `RATE_LIMITED` | More than 30 messages in 10 s from one IP | Stays open |
| `ROOM_FULL` | Joining a room that has `MAX_ROOM_PARTICIPANTS` members (on connect or via `join`) | Followed by close `4001` |

`message` is always server-defined text and never echoes client input.

### Health and telemetry

`GET /health` returns aggregate, ephemeral counters only, never room IDs, IPs or payloads:

```json
{ "status": "ok", "timestamp": 1764748800000, "version": "0.1.0",
  "uptimeSeconds": 3605, "activeRooms": 12, "totalConnections": 87 }
```

`totalConnections` counts every open WebSocket, including sockets that sent `leave`. The response is sent with `Cache-Control: no-store`.

### Logging

Server logs never contain client IPs, room IDs or payloads. Rooms appear as `room#<8 hex>`, a salted SHA-256 tag that is stable within one process run (so log lines can be correlated) but changes on every restart and can't be reversed into the room ID.

3. **Crypto Layer (`/packages/crypto`)**:
   - Standalone library wrapping standard Web Crypto API calls.
   - Key generation, ECDH P-256 derivation, and AES-256-GCM encryption/decryption routines.

## Threat Boundary

- **Trusted**: Local browser execution context.
- **Untrusted**: Network transport, WebSocket relay server, external proxies.
- **Data Protection**: Confidentiality and integrity guaranteed via AES-256-GCM authenticated encryption. The server has no visibility into message plaintext.
