---
title: "Discovery - 0000005-human-auth"
summary: "Raw findings before the self-check for human sign-in and per-canvas access control."
---
# Discovery - 0000005-human-auth

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000004 and 0000014 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `d0c135f` after PR #5 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.4.0`. Release size: `large`.
- Prior features (`plan/_archive/`):
  - 0000001 walking skeleton: two browsers share one sticky through Hocuspocus and Yjs.
  - 0000002 EventStorming stickies: eight kinds, edit, move, and delete.
  - 0000003 infinite canvas: pan, zoom, culling, and the performance suites.
  - 0000014 CI sync metric: Node clients time sync latency in CI.
  - 0000004 persistence: PostgreSQL storage, migrations, and JSON export and import.
- Constraining ADRs: 0003 (canvas schema), 0004 (workspace and CI), 0009 and 0010 (performance gate), 0011 (PostgreSQL storage), 0012 (JSON format).
- Component and data-ownership map:
  - `sync-server` owns `canvas_documents` and `schema_migrations`. It runs numbered SQL migrations at start-up.
  - `board-model` owns the canvas schema and the JSON format.
  - `canvas-web` opens `/c/{canvasId}`. A visit to `/` creates a random canvas id.
  - `e2e` owns the Playwright suites and the performance baseline.
- `src/sync-server/src/index.ts` checks the canvas id in `onConnect`. It has no `onAuthenticate` hook. Any client reads and writes any canvas.
- Hocuspocus 4.10 offers `onAuthenticate` with `connectionConfig.readOnly`, and `onTokenSync` for a token refresh on an open connection.
- The sync server answers HTTP through `onRequest`. Only `GET /health` exists.
- Playwright and the perf suite start the sync server and Vite through `webServer` entries with `SYNC_STORAGE=memory`.

### Environment

- `docker info` works. The `keycloak/keycloak:26.4` image pulls from Docker Hub. `quay.io` sits outside the network allowlist.
- PostgreSQL 16 runs locally on port 54329 for the storage tests.
- Baseline: the clean clone fails 1 test, `src/sync-server/test/import-sync.test.ts`. The receiver count reaches 10,000 before the sender's last acknowledgements arrive.

### Backlog

- 0000012 WebSocket origin allowlist: pull in. Its entry pairs it with this row.
- 0000013 server-side document validation: leave. Row 0000007 adds agent writers and takes it. This row adds read-only enforcement for viewers.
- 0000015 same-runner frame-time gate: leave. The gate passed on rerun.

### Open questions for the self-check

- How do Node test clients and the perf suite get tokens without a browser?
- How does the token issuer match when the browser and the sync server reach Keycloak through different host names?
- Who owns a canvas that existed before this row?
