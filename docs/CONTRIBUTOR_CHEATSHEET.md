# Contributor Cheat Sheet 🏴‍☠️

A fast, practical guide for first-time contributors — Windows, macOS, and Linux. For the formal rules see [CONTRIBUTING.md](../CONTRIBUTING.md); this page is the copy-paste version.

ChatterRoom is a pnpm monorepo with three workspaces:

| Workspace | What it is |
|---|---|
| `client/` | React 18 + Vite + TypeScript + Tailwind UI |
| `server/` | Node.js + Fastify + WebSocket in-memory relay |
| `packages/crypto/` | `@chatterroom/crypto` — Web Crypto (ECDH P-256, AES-256-GCM) utilities |

Original repo (upstream): <https://github.com/PiratesOfDevs/ChatterRoom>

## Prerequisites

- **Node.js ≥ 18** and **pnpm ≥ 8** (the repo pins its workspace setup for pnpm; see Workspace Manager notes below)
- **Git**

```bash
node --version   # >= 18
pnpm --version   # >= 8
git --version
```

### Workspace manager notes

- **macOS / Linux:** `corepack enable` ships with Node ≥ 16.9 and activates the right pnpm: `corepack enable && corepack prepare pnpm@latest --activate`
- **Windows (PowerShell/CMD):** if `pnpm` is not recognised, don't install it globally first — use Corepack:
  ```powershell
  corepack enable
  corepack pnpm --version
  corepack pnpm install
  ```
  Then either keep prefixing `corepack pnpm …` or re-open the terminal so the `pnpm` shim resolves. If PowerShell blocks script shims, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or just use the `corepack pnpm` form above.

## 1. Fork & clone

1. Fork `PiratesOfDevs/ChatterRoom` on GitHub (button top-right) → `github.com/<you>/ChatterRoom`.
2. Clone **your fork**, and add upstream:

```bash
git clone https://github.com/<you>/ChatterRoom.git
cd ChatterRoom
git remote add upstream https://github.com/PiratesOfDevs/ChatterRoom.git
git remote -v   # origin = your fork, upstream = PiratesOfDevs/ChatterRoom
```

## 2. Sync with upstream

Do this before starting work and before opening/updating a PR:

```bash
git fetch upstream
git checkout main
git merge --ff-only upstream/main   # or: git rebase upstream/main
git push origin main                # keep your fork's main current
```

## 3. Claim an issue (required first step)

Per [CONTRIBUTING.md](../CONTRIBUTING.md): **do not write code without an assigned issue.**

1. Comment `I'd like to claim this` on the GitHub issue.
2. Open a **Draft PR within 72 hours** — inactive claims after 72 hours are unassigned and reopened.

## 4. Branch

Branch off an up-to-date `main`, named `feat/<feature>`, `fix/<bug>`, or `docs/<topic>`:

```bash
git checkout -b feat/my-feature
# or: git checkout -b fix/my-bug-fix
# or: git checkout -b docs/my-topic
```

## 5. Install, run, test

```bash
pnpm install
pnpm dev        # builds @chatterroom/crypto first, then runs client + server
```

- Client: <http://localhost:5173> · Server: <http://localhost:3001>

| Command | What it does |
|---|---|
| `pnpm --filter @chatterroom/crypto build` | Build the crypto package (do this first — see pitfalls) |
| `pnpm build` | Build crypto, then client, then server |
| `pnpm lint` | `tsc --noEmit` in every workspace |
| `pnpm test` | Vitest in crypto, server, and client |
| `pnpm --filter client test` | Tests for one workspace only (`@chatterroom/crypto`, `server`, `client` all work) |

## 6. Commit & PR

Conventional Commits, e.g. `feat(client): add typing indicator (#58)` — types: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`.

Open the PR to **`PiratesOfDevs/ChatterRoom:main`** (not your fork's main) and reference the issue, e.g. `Closes #58`. PRs must pass TypeScript + lint (`pnpm lint`), pass tests (`pnpm test`), add no extraneous dependencies, and stay strictly within the issue scope.

### Rebasing your branch onto latest main

```bash
git fetch upstream
git rebase upstream/main
# resolve conflicts, then:
git add <resolved-files>
git rebase --continue
pnpm test
git push --force-with-lease origin feat/my-feature   # only ever force-push YOUR fork branch
```

## Monorepo pitfalls & quick fixes

| Symptom | Fix |
|---|---|
| `Cannot find module '@chatterroom/crypto'` / stale crypto types in client or server | Build crypto first: `pnpm --filter @chatterroom/crypto build` (root `pnpm dev` / `pnpm build` already do this — the trap is running a workspace on its own) |
| `pnpm: command not found` (fresh Windows machine) | `corepack enable`, then `corepack pnpm install` (see Prerequisites) |
| Weird errors after switching branches | Re-run `pnpm install` — branch switches don't update `node_modules` for you |
| Port `5173` / `3001` already in use | Stop the other dev server/process using it, or run the client on another port: `pnpm --filter client dev -- --port 5174` |
| Tests fail on Node 18 about missing global `crypto` | Known quirk — client tests polyfill WebCrypto from `node:crypto`; if you add tests, follow `client/tests/useCrypto.test.ts` |

## 🔒 Security checklist (non-negotiable)

ChatterRoom's whole model is: **the server is a blind relay**. See [docs/SECURITY.md](SECURITY.md) and [docs/THREAT_MODEL.md](THREAT_MODEL.md).

- [ ] **Never send the room key (`#key`) to the server** — keys live only in the URL hash fragment (`/room/<id>#<key>`); browsers never transmit fragments. Never move the key into a path, query string, request body, or header.
- [ ] **Never log plaintexts, keys, or ciphertext payloads** — not in server logs, not in client `console.log`s left in code, not in error messages. Errors must never embed the hash/key.
- [ ] **WebCrypto only** — use `crypto.subtle` / `crypto.getRandomValues` from `@chatterroom/crypto`. No npm crypto libraries, no hand-rolled cipher/KDF.
- [ ] **Fresh IV per message** — AES-GCM payloads rely on a unique random IV per encryption; never reuse or hard-code one.
- [ ] **Zero server storage** — don't add persistence of messages, keys, or room contents; room state is in-memory and discarded on disconnect.
- [ ] **Test keys are fake** — use obviously-fake keys (e.g. `'0123456789abcdef'.repeat(4)`) in tests, never a real room link.

## Working docs

- [CONTRIBUTING.md](../CONTRIBUTING.md) — formal workflow & claim policy
- [docs/SECURITY.md](SECURITY.md) — cryptographic primitives & guarantees
- [docs/THREAT_MODEL.md](THREAT_MODEL.md) — adversary models & residual risks
- [docs/ARCHITECTURE.md](ARCHITECTURE.md) — system design
- [README.md](../README.md) — quick start & overview
