---
title: "Discovery - 0000143-database-test-stability"
summary: "Raw findings before the self-check for stable database and order tests."
---
# Discovery - 0000143-database-test-stability

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000142 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #148 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.94`. sync-server `0.18.34`.
- Backlog 0000143 reports a creation-order tie and database hooks at the 10 s limit. The Docker VM paused containers for up to 4.4 s at a time.
- Probe: with `Date.now` frozen, the kind filter test in `phase-notes-api.test.ts` failed 5 times in 6.
- Probe: an id-only sort failed that test and 4 others. The `board-model` ordering test checks the comparator itself. The 3 `delete-undo` tests pin distinct clock values, so they hold.
- The export test in `phase-notes-api.test.ts` compares notes in list order, which is the same tie.
- `resetDatabase` in `test/pg.ts` sends 8 drop statements. `vitest.config.ts` sets `testTimeout: 10000` and no hook limit.
- With `TEST_DATABASE_URL` set, the sync-server suite passed here: 419 passed, 1 skipped.
- Backlog: empty.
- Repo instructions: none.
