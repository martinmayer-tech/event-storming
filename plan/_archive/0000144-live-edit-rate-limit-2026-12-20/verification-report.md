# Verification Report - 0000144-live-edit-rate-limit

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. The first run had 1 failure, a wrong total in a coverage doc, and the next commit corrected it.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the server slows a flood and loses nothing | Vitest | verified | message-pace.test.ts: a real client sent 2,000 moves at once. The last one reached a second client, no sooner than the pace allows. |
| AC-2: others stay fast | Vitest | verified | message-pace.test.ts: during that flood, 20 edits of another person arrived within 500 ms at p95. `pnpm perf:load` passed with 50 people and 10 agents, at 155 ms p95. |
| AC-3: a flood holds no memory and no lock | Vitest | verified | message-pace.test.ts: a 30 MB flood stayed in the client while the socket paused. A server stop took under 5 s. The edits of a removed member stopped with the removal, and about 355 more landed without the check. |
