---
title: "Discovery - 0000071-offline-diff-sync"
summary: "Raw findings before the self-check for the offline diff fix."
---
# Discovery - 0000071-offline-diff-sync

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000070 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #72 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.25`. sync-server `0.18.9`.
- A scratch probe ran a real sync server on the memory store:
  - A provider synced, then disconnected, then imported 3,000 stickies of 300 euro signs each.
  - On reconnect the provider sent the whole offline diff, about 3 MB, as one SyncStep2.
  - The server closed each attempt with 1009. Seven closes followed in 6 s, and the server held 0 stickies.
- `MAX_MESSAGE_BYTES` (`index.ts:167`) is 1 MiB. `index.ts:419` passes it to `ws` as `maxPayload`.
- `importCanvas` writes batches of 250 stickies (ADR-0012). Batching helps only while the link is up.
- The page keeps edits and import enabled while offline (`CanvasPage.tsx:353`). It also restores a local copy on open (ADR-0017), which can hold a whole canvas.
- No limit caps the sticky count. `test/import-sync.test.ts` syncs 10,000 stickies of about 900 bytes of text each.
- Hocuspocus closes an unauthenticated connection whose queue passes 5 MiB. `ws` still reads each whole frame up to `maxPayload` first.
- The event stream keeps its own 1 MiB cap (`events.ts:291`, ADR-0021).
- Tests: `sync-server/test/import-sync.test.ts`. No test covers the Yjs socket cap.
- Constraining ADRs: ADR-0012 (import batches), ADR-0016 (reconnect), ADR-0017 (local copies), ADR-0021.
- Backlog: empty.
- Repo instructions: none.
