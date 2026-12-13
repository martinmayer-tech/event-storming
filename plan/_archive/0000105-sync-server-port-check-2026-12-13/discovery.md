---
title: "Discovery - 0000105-sync-server-port-check"
summary: "Raw findings before the self-check for the sync server port check."
---
# Discovery - 0000105-sync-server-port-check

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000104 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #106 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.59`. sync-server `0.18.22`.
- `main.ts:5` reads `Number(process.env.PORT ?? 1234)` with no check.
- With `PORT=abc` or `PORT=70000`, the start writes `{"event":"storage-unavailable","code":"ERR_SOCKET_BAD_PORT"}`. The storage works.
- `main.ts:48` labels every `createSyncServer` failure `storage-unavailable`.
- With the port busy, Hocuspocus emits an `error` event that nothing handles. The process writes a 20-line stack and exits 1.
- Hocuspocus `Server.listen` resolves on the listen callback and never listens for `error` (version 4.10.0).
- The contract says each start failure writes one JSON line to stderr (`interface-contract.md:46`).
- `test/main.test.ts` starts `src/main.ts` with `PORT=0` in each case.
- Backlog: empty.
- Repo instructions: none.
