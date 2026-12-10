# Changelog (0000018-bounded-history-writes, 10 DEC 2026)

**Feature:** Bounded history writes
**Version:** 0.12.0
**PR:** [#16](https://github.com/martinmayer-tech/event-storming/pull/16)

## What changed

- A queued history update for one actor and sticky absorbs later updates within 5 s. A long drag behind a slow write costs one write.
- Each canvas queue holds at most 1,000 writes. Past that, the recorder drops the entry and logs `history-dropped` with a count.
- The Postgres store trims on the first insert per canvas, then on every 100th. A canvas still never holds more than 10,000 entries.
- ADR-0028 records the decision and amends ADR-0023.

## Why

The 0000009 security review found that the history queue had no bound (S-003). If PostgreSQL fell behind, memory and push lag grew without limit.

## Deviations

- A trim keeps 9,901 rows, not 10,000, so the 10,000 promise in `docs/agent-api.md` holds between trims.
- The run filed backlog 0000020 for an existing flaky long poll test in `agent-mcp`, and added roadmap row 17.

## Validation results

- Against PostgreSQL with a held table lock, 300 drag frames gave one row, and 1,100 adds dropped 102 with two log lines.
- The clean clone with PostgreSQL passed 838 tests and skipped 1. Lint and type checks pass.

## Skipped phases

None
