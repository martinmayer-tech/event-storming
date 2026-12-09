# Changelog (0000004-persistence-export, 09 DEC 2026)

**Feature:** Persistence and JSON exchange
**Version:** 0.4.0
**PR:** [#5](https://github.com/martinmayer-tech/event-storming/pull/5)

## What changed

- The sync server stores each canvas in PostgreSQL. A canvas survives a server restart and keeps its stickies after the last client leaves.
- A change reaches the database within 2 s. A graceful stop stores every open canvas.
- Numbered SQL migrations run at start-up under an advisory lock.
- The server exits with a `storage-unavailable` log line when `DATABASE_URL` is missing or the database refuses. `SYNC_STORAGE=memory` keeps the old memory mode.
- The canvas page has **Export JSON** and **Import JSON** buttons. Import merges by id and rejects a bad file with an alert.
- Docker Compose runs PostgreSQL with a named volume. CI runs the storage tests on PostgreSQL and checks a restart in the Compose stack.

## Why

The north star asks that canvases survive a server restart and export to and import from JSON. Until now a restart or an empty room erased the map.

## Deviations

- Import writes batches of 250 stickies, not one transaction. One transaction for 10,000 stickies exceeded the 1 MiB server message cap (S-001, ADR-0012).
- REQ-001 AC-3 now names the `storage-unavailable` event, which ADR-0011 and the code use.
- The restart check lives in `src/e2e/scripts/persist-check.ts` and runs in the Compose CI job.
- `docker compose build` cannot reach npm in this session, so CI alone builds the images.

## Validation results

- 148 Vitest cases and 11 Playwright cases pass. Lint, type checks, and `pnpm audit` pass.
- The running app verified all 11 criteria, including 2,001 stickies across a SIGTERM restart.
- No critical or high security finding. Access control and update validation stay open for row 0000005 and backlog 0000013.

## Skipped phases

None
