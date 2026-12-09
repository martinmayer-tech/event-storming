---
title: "Discovery - 0000006-sync-resilience"
summary: "Raw findings before the self-check for offline editing, latency, and scale."
---
# Discovery - 0000006-sync-resilience

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000005 and 0000014 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `d006896` after PR #6 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.5.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- Prior features (`plan/_archive/`):
  - 0000001 walking skeleton: two browsers share one sticky through Hocuspocus and Yjs.
  - 0000002 EventStorming stickies: eight kinds, edit, move, and delete.
  - 0000003 infinite canvas: pan, zoom, culling, and the performance suites.
  - 0000014 CI sync metric: two Node clients time sync latency in CI.
  - 0000004 persistence: PostgreSQL storage and JSON exchange.
  - 0000005 human auth: Keycloak sign-in, membership, sharing, and viewers.
- Constraining ADRs:
  - 0003 canvas document schema, and 0007 sticky kind field.
  - 0009 and 0010: the Performance gate and the Node sync latency metric.
  - 0011 PostgreSQL storage: the storage extension stores a canvas after a 500 ms debounce, at most 2,000 ms.
  - 0013 to 0015: token checks, membership, and the origin allowlist. A reconnect needs a fresh token.
- Sync path today:
  - Yjs 13.6 documents, `@hocuspocus/provider` 4.10 in canvas-web and e2e, and `@hocuspocus/server` 4.10.
  - `session.ts` reports `connected` or `disconnected`. The page shows the status line only.
  - Edits apply to the local Yjs document first, so a disconnected tab may keep its edits in memory. A reload loses them, because no local store exists.
- Tests today:
  - `board-model.test.ts:37` checks that two documents converge with updates in reverse order.
  - `sync-server.test.ts:122` checks convergence of two clients through a real server.
  - No test injects delay, drops or duplicates updates, or runs 20 clients.
- Performance today:
  - `src/e2e/perf/syncLatency.ts` times one sender and one receiver with no injected delay.
  - The Performance gate compares p95 against a stored baseline and fails on a regression above 10%.

### Environment

- PostgreSQL 16 runs on port 54329. Docker and Keycloak run again after a container restart.
- `docker compose build` cannot reach npm in this session, so CI builds the images.
- Baseline: the clean clone install and `pnpm test` pass, with 259 Vitest cases. Inherited failures: none.

### Backlog

- 0000013 server-side document validation: leave. The roadmap assigns it to row 0000007 agent API.
- 0000015 same-runner frame-time gate: leave. The gate has not failed a good build since PR 5. This row adds a latency check, not a frame-time change.

### Open questions for the spike

- What p95 do 20 clients reach with 50 ms of delay on each hop?
- Do disconnected clients converge after concurrent adds, edits, moves, and deletes?
- Does `y-indexeddb` work here, so offline edits survive a reload?
- How fast does a seeded random convergence test with drops, duplicates, and reordering run?

## Spike findings

Scripts and screenshots sit in the session scratchpad under `spike6/`. The repo stayed unchanged.

- **Latency, 20 clients, 50 ms per hop:** p95 is 107.6 ms over 400 samples when senders take turns. It is 120.0 ms when all 20 add at once. Without delay, p95 is 5.2 ms. The floor is 100 ms. Storage debounce affects only the store, not the broadcast.
- **Offline merge:** a 2 s cut converged in 327 ms, and a 15 s cut in 14.2 s. Adds, edits, moves, and deletes on both sides gave no lost or duplicated stickies.
- **Merge rules:** a delete wins over a concurrent move or edit. Different fields of one sticky merge. The same field resolves by Yjs client id, not by time.
- **Reconnect delay:** the provider backs off up to 30 s. It detects a half-open link only after 30 s without a message.
- **Stale token:** a token that expires during an outage breaks the reconnect. The server accepts it within the 30 s clock tolerance, then closes at once with `token-expired`, about 20 times. It then refuses with `invalid-token`, and the offline edits never reach the server. In canvas-web the page then asks for a reload, which loses the edits.
- **Local store:** `y-indexeddb` 9.0.12 installs with Yjs 13.6.33. In Chromium it restored added, edited, and deleted stickies after a reload. Its last release dates from 2023-11. `idb-keyval` 6.3.0 is a maintained fallback for a snapshot store.
- **Convergence test:** a seeded test with 5 documents, 1,000 operations, 10% drops, 10% duplicates, random order, and a final state-vector exchange passed 100 seeds. One run takes about 0.6 s. Compare `listStickies` output, never the raw map JSON.
- **Browser:** canvas-web showed "Disconnected" 16 ms after a cut and kept **Add sticky** enabled. Two pages converged 2.8 s after the link returned. A page that loads while the server is unreachable stays read-only.
