---
title: "Discovery - 0000059-canvas-web-coverage-counts"
summary: "Raw findings before the self-check for the coverage count fix."
---
# Discovery - 0000059-canvas-web-coverage-counts

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000058 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #60 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.13`. `e2e` is at `0.24.1`.
- The agent counted each suite with the Vitest JSON reporter and compared the counts with each `docs/test-coverage.md`.
- `canvas-web`: the file table sums to 347, and Vitest runs 347. The Counts table reads Unit 264 and Integration 4, which make 268.
- `board-model`: the file table sums to 250, and Vitest runs 250. The Counts table reads Unit 246 and Integration 0.
- `sync-server`: the file table sums to 335, and Vitest runs 335. The Counts table reads Unit 91 and Integration 237, which make 328.
- `e2e` Vitest table: it lists 9 files with a total of 41. Vitest runs 54 in 10 files.
  - `perf/pairedGate.test.ts` holds 11 tests and has no row.
  - `perf/report.test.ts` holds 8 tests, and its row reads 6.
- `e2e` Playwright table: the rows sum to 40, and Playwright passes 40. Its Total row reads 35.
- `agent-mcp`: the file table, the total, and the split all read 111.
- No check compares a total with its rows, so each new test left a count behind.
- Constraining ADRs: ADR-0064 (configuration manifest check reads docs from a test).
- Backlog: empty.
- Repo instructions: none.
