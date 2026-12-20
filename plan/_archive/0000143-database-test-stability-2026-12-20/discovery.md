---
title: "Discovery - 0000143-database-test-stability"
summary: "Raw findings before the self-check for Stable database and order tests."
---
# Discovery - 0000143-database-test-stability

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000143-database-test-stability` at `origin/main` after PR #148 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.94`.
- `src/board-model/src/index.ts` sets `createdAt` from the clock and breaks a tie by random id.
- With one fixed clock value for every sticky, seven order tests in two packages failed at random over four runs.
- `src/sync-server/vitest.config.ts` sets 10 s for a test and leaves the 10 s default for hooks.
- `resetDatabase` sends eight statements, so one hook can meet several pauses.
- The slowest of 900 inserts took 4.4 s with disk sync on, and 4.1 s with it off.
- Backlog: pulled in 0000143. The other entries serve later rows.
- Repo instructions: none.
