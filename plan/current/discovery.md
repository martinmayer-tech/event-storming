---
title: "Discovery - 0000040-chat-store-pruning"
summary: "Raw findings before the self-check for pruning the in-memory chat store."
---
# Discovery - 0000040-chat-store-pruning

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000039 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `2baedaf` after PR #41 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `sync-server` is at `0.18.1`.
- `createChatStore` in `src/sync-server/src/chat.ts` keeps one entry per canvas in a `Map`. It never deletes an entry.
- Each entry holds a `sends` map of send times per actor. A key drops its old times only on that actor's next send, and the key itself stays.
- The age prune runs only on the canvas that gets an `add` or a `list` call.
- A reader's cursor is the canvas `lastSeq`. An `after` above `lastSeq` counts as 0.
- `createRateLimiter` in `src/rateLimit.ts` (ADR-0049) gives the same sliding window and drops idle keys.
- Tests: `src/sync-server/test/chat-store.test.ts` and `test/chat-api.test.ts`.
- Constraining ADRs: ADR-0035 and ADR-0049.
- Backlog: empty.
- Repo instructions: none.
