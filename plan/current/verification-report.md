# Verification Report - 0000142-oversized-body-answer

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. The first run had 1 failure in `storage.test.ts`, whose 2 s limit met a paused Docker VM. Row 0000143 covers it.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an oversized body gets a readable 400 | Vitest | verified | test/oversized-body.test.ts: 40 uploads on two routes, declared and chunked, each read the 400 answer. The import cases failed with `EPIPE` before the fix. |
| AC-2: the drain has limits | Vitest | verified | test/oversized-body.test.ts: the drain ended at 100 bytes, at 50 ms, and when the client left |
