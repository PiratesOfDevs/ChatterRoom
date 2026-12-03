# Threat Model & Security Boundaries

## 1. System Assets
- **Message Plaintext**: High value. Must never be visible to the network or relay server.
- **Room Key**: High value. Derived from URL hash fragment (`#`). Never sent in HTTP requests.
- **Identity & Metadata**: Minimal value. Nicknames are ephemeral; no persistent user accounts.

## 2. Adversary Models

### A. Network Adversary (ISP, Wi-Fi eavesdropper, MITM)
- **Capability**: Can intercept network packets between client and relay server.
- **Mitigation**: WSS (TLS 1.3) protects transport. Payload is separately encrypted with AES-256-GCM. An attacker sees only ciphertext.

### B. Compromised Relay Server
- **Capability**: Full control over WebSocket server memory, routing, and logs.
- **Mitigation**: Server has zero decryption keys. Keys reside exclusively in client memory and the URL hash (`#`). Server cannot decrypt messages.

### C. Malicious Room Participant
- **Capability**: A legitimate member of the room possessing the room key.
- **Mitigation**: ChatterRoom does not protect against bad actors inside your private room. If an adversary has the link, they can read messages. Use out-of-band verification to share links.

### D. Resource-Exhaustion Attacker (DoS)
- **Capability**: Opens many WebSocket connections or floods rooms to exhaust relay memory, CPU, or bandwidth.
- **Mitigations**:
  - Per-IP message rate limit (30 messages / 10 s).
  - Frame size and shape validation (64 KB max).
  - **Room capacity cap** (`MAX_ROOM_PARTICIPANTS`, default 50): bounds per-message fan-out and per-room memory. Extra sockets are closed with `4001`.
  - **Idle room reaper** (`ROOM_IDLE_TTL_MS`, default 5 min): removes rooms whose members stopped answering heartbeats or never cleanly closed.
  - Heartbeat terminates sockets that miss a pong within 10 s.
- **Not yet mitigated**: an attacker opening many *different* rooms from one IP (each under the cap, auto-answering pings). A global room cap and a per-IP connection cap are planned as a follow-up.

## 3. Residual Risks & Non-Goals
- **Traffic Analysis**: Relay observes message count, payload sizes, and connection timestamps. It doesn't write client IPs or room IDs to logs (rooms are logged as salted, per-process `room#<tag>` hashes), and `/health` exposes only aggregate counts. Client IPs are held in memory only for rate limiting.
- **Endpoint Compromise**: If a user's machine/browser is compromised (malware, screen recording), plaintext in DOM is readable.
