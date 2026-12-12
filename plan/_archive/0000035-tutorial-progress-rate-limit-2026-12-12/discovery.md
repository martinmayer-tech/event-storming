---
title: "Discovery - 0000035-tutorial-progress-rate-limit"
summary: "Raw findings before the self-check for a rate limit on the tutorial progress route."
---
# Discovery - 0000035-tutorial-progress-rate-limit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000034 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `1315b10` after PR #36 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `sync-server` is at `0.17.0` and `canvas-web` at `0.23.0`.
- `PUT /tutorial-progress` in `src/sync-server/src/canvasApi.ts` reads the body and calls `store.put` with no rate check.
- The route table marks it `write: false`, so viewers may call it (ADR-0045).
- Each call may carry 256 KiB and becomes one PostgreSQL upsert.
- Chat holds the only per-actor limit: 10 sends per 10 s, kept in `src/sync-server/src/chat.ts`, answered as 429 `rate-limited`.
- The OpenAPI response `RateLimited` names the chat limit in its text.
- The browser writer `createSyncedTutorialProgress` runs one call at a time and sends only the latest waiting record. A failed call drops the record until the next save.
- Tests that touch the route: `src/sync-server/test/tutorial-progress-api.test.ts`, `src/canvas-web/test/tutorial-progress-sync.test.ts`, and `src/e2e/tests/tutorial.spec.ts`.
- Constraining ADRs: ADR-0035 (chat limit), ADR-0045 (progress on the sync server), and ADR-0047.
- Backlog: empty after 0000034.
- Repo instructions: none.
