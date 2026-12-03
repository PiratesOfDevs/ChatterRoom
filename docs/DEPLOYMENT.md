# Deployment

## Local Development

```bash
pnpm install
pnpm dev
```

- Web UI: `http://localhost:5173`
- Relay Server: `http://localhost:3001`
- Health check: `GET http://localhost:3001/health`. It returns `status`, `timestamp`, `version`, `uptimeSeconds`, `activeRooms` and `totalConnections`: counts only, no room IDs or IPs. Suitable for uptime monitors and container health checks.

## Docker Deployment

Build and run both client and relay containers:

```bash
docker-compose up --build -d
```

## Production Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Fastify relay listening port | `3001` |
| `CLIENT_URL` | Allowed CORS origin for frontend | `http://localhost:5173` |
| `NODE_ENV` | Runtime environment (`development`/`production`) | `development` |
| `MAX_ROOM_PARTICIPANTS` | Max sockets per room. Further connections are closed with code `4001`. Invalid values fall back to the default. | `50` |
| `ROOM_IDLE_TTL_MS` | Reap a room after this many ms with no valid messages and no heartbeat pongs from any member. Sockets are closed with `4002`. Minimum `80000` (2× the 40 s heartbeat window). | `300000` |
