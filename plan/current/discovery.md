---
title: "Discovery - 0000142-oversized-body-answer"
summary: "Raw findings before the self-check for Answer to an oversized upload."
---
# Discovery - 0000142-oversized-body-answer

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000142-oversized-body-answer` at `origin/main` after PR #147 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.93`.
- `canvas-api.test.ts` sends 5 MiB and fails on macOS with `EPIPE` in most runs. It passes on Linux.
- `src/sync-server/src/api.ts` and `src/sync-server/src/canvasApi.ts` both answer `body-too-large` with `Connection: close` and leave the body unread.
- Both read loops use `for await`, which destroys the request when it stops early.
- A Node client that writes its whole body before it reads fails the same way on the import route.
- Backlog: pulled in 0000142. The other entries serve later rows.
- Repo instructions: none.
