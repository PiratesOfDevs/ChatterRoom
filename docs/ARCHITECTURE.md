# System Architecture

## Architecture Overview

ChatterRoom is a distributed client-server application optimized for zero persistence and zero-knowledge message relaying.

### System overview

```mermaid
flowchart LR
    subgraph Client["Browser client (React + Vite)"]
        UI["UI — Home / Room"]
        UC["useCrypto<br/>key from URL hash fragment"]
        WS["useWebSocket<br/>reconnect with backoff"]
        UI --- UC
        UI --- WS
    end
    subgraph Server["Relay server (Fastify + ws)"]
        HTTP["HTTP — GET /health"]
        HND["WS handler<br/>validate + rate-limit"]
        RM["RoomManager<br/>in-memory rooms"]
        HB["Heartbeat + idle reaper"]
        HTTP --> RM
        HND --> RM
        HB --> RM
    end
    CRYPTO["@chatterroom/crypto<br/>AES-256-GCM - ECDH P-256"]
    UC -.-> CRYPTO
    WS ==>|"WSS — encrypted payloads only"| HND
    WS -.->|"room_info, error frames, close codes"| HND
```

The server is a blind relay: it validates frame shape/size and rate-limits, then
dispatches opaque ciphertext between room peers. It never holds a room key or
message plaintext, and room state exists only in memory.

### Encryption flow

```mermaid
flowchart TD
    GEN["Creator generates a random room key<br/>(32 bytes — 43-char base64url, legacy links use 64-char hex)"]
    LINK["Room link carries the key in the URL hash fragment<br/>/room/ROOM_ID#KEY — fragments are never sent to a server"]
    DERIVE["Each participant derives or imports the same<br/>AES-256-GCM room key locally (HKDF / importRoomKey)"]
    ENC["Sender encrypts plaintext with a fresh<br/>12-byte random IV per message"]
    PAYLOAD["JSON payload { ciphertext, iv }<br/>sent as the chat message data"]
    RELAY["Server relays ciphertext to the other room members<br/>— it cannot decrypt, and stores nothing"]
    DEC["Receiver decrypts locally — the GCM tag<br/>verifies integrity before anything renders"]
    OK["Plaintext rendered in the receiver UI"]
    DROP["Tampered or undecryptable payloads are dropped"]
    GEN --> LINK --> DERIVE --> ENC --> PAYLOAD --> RELAY --> DEC
    DEC -->|"tag verifies"| OK
    DEC -->|"tag fails"| DROP
```

Anyone who opens the same link derives the same key; anyone without it sees only
ciphertext. The crypto package also provides ECDH P-256 key agreement, but the
current room flow uses the shared room key above — messages are not encrypted
per-participant.

### WebSocket message flow

```mermaid
sequenceDiagram
    participant A as Client A
    participant S as Relay server
    participant B as Client B
    A->>S: connect with room=ROOM_ID
    S->>S: joinRoom — create room or join, capacity check
    alt Room is full (50 members)
        S-->>A: error ROOM_FULL, then close 4001
    else Room joined
        S-->>A: room_info with member count
        S-->>B: room_info with member count
    end
    A->>A: encrypt message locally (fresh IV)
    A->>S: chat frame with ciphertext payload
    S->>S: rate-limit (30 msgs / 10 s / IP), then validate size and shape
    alt Rate-limited or invalid frame
        S-->>A: RATE_LIMITED or INVALID_PAYLOAD error (stays open)
    else Valid
        S->>S: touch room activity
        S-->>B: broadcast to room members except sender
        B->>B: decrypt and render plaintext
    end
    loop Every 30 s
        S->>A: ping
        A-->>S: pong within 10 s (else socket terminated)
        Note over S: pongs also count as room activity
    end
```

Disconnects and `leave` frames remove the socket from the room; the remaining
members get a fresh `room_info` count. Terminal close codes (`4000` missing room,
`4001` full, `4002` idle-closed) stop the client's reconnect, while any other
drop triggers exponential-backoff reconnect — see the close-code table below.

### Room lifecycle

```mermaid
stateDiagram-v2
    state "Active<br/>(1 to MAX_ROOM_PARTICIPANTS members)" as Active
    [*] --> Active: first client joins<br/>(room created in memory)
    Active --> Active: member joins or leaves<br/>(not the last) / valid message or pong
    Active --> Destroyed: last member leaves<br/>or disconnects
    Active --> Reaped: idle reaper — no activity for<br/>ROOM_IDLE_TTL_MS (default 5 min)
    Reaped --> Destroyed: sockets closed with code 4002
    Destroyed --> [*]
    note right of Active
        Broadcasts room_info on join/leave.<br/>Capacity and idle limits come from env config.<br/>A destroyed or reaped room can be recreated<br/>by opening the same room link again.
    end note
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
