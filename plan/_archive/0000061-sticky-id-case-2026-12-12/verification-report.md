---
title: "Verification Report - 0000061-sticky-id-case"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000061-sticky-id-case

## Started

- Keycloak, and a memory sync server on port 1234 that the agent started and stopped.
- A scratch `tsx` script. It signs `alice` in through the `e2e-cli` password grant and claims a new canvas over Yjs.
- The script imports a file with the id `0B0E5C1D-AAAA-4BBB-8CCC-DDDDEEEEFFFF`, then imports it again in lower case. It then calls get, patch, and delete over REST.
- The same script against the `origin/main` `canvasJson.ts` and `canvasApi.ts`.

## Run

1. New code: the first import added 1, and the list showed the id in lower case.
2. New code: the lower-case re-import added 0 and skipped 1.
3. New code: get by the lower-case id answered 200, and patch by the upper-case id answered 200. Delete answered 204, and the canvas then held 0 stickies.
4. Old code: the list showed the id in upper case. The lower-case re-import added a second sticky.
5. Old code: get, patch, and delete reached the lower-case copy only. The upper-case sticky remained.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Live import and parser test | verified | Step 1. `canvas-json.test.ts:404`. |
| REQ-001 AC-2 | Live re-import and parser tests | verified | Step 2. `canvas-json.test.ts:412` and `:416`. |
| REQ-002 AC-1 | Live REST calls and route test | verified | Step 3. `canvas-api.test.ts:460`. The route test plants an upper-case key that the live run cannot store. |
| REQ-002 AC-2 | Route test | verified | `canvas-api.test.ts:460` ends with a 404 after the delete. The existing unknown-id test still passes. |
