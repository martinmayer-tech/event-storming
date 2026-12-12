---
title: "Discovery - 0000038-storage-error-codes"
summary: "Raw findings before the self-check for storage-error logs in two sync-server stores."
---
# Discovery - 0000038-storage-error-codes

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000037 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `6ee8bc1` after PR #39 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `sync-server` is at `0.18.0`.
- The API catch-all in `src/sync-server/src/canvasApi.ts` logs `api-error` with no code. Its comment says each store logs its own `storage-error` code first.
- The access, agent token, and canvas stores do that. Each wraps its queries and logs `storage-error` with the pg code only.
- The Postgres tutorial progress store (`tutorialProgress.ts`) calls `pool.query` in `get` and `put` with no catch. Its factory takes no logger.
- The Postgres history store (`history.ts`) reads `page` with no catch. The history recorder already logs `history-write-failed` with a code for `append` and `mergeLatest`.
- Four files hold their own copy of `errorCode`.
- Tests: `test/tutorial-progress-store.test.ts` and `test/history-store.test.ts` build the stores with a real pool.
- Constraining ADRs: ADR-0023, ADR-0028, and ADR-0045.
- Backlog: empty.
- Repo instructions: none.
