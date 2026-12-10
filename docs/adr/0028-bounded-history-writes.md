---
title: "ADR 0028: Bounded history writes"
summary: "The history recorder coalesces queued updates and caps each canvas queue at 1,000 writes. The Postgres store trims on every 100th insert."
status: "accepted"
component: "sync-server"
version: "0.12.0"
---
# ADR-0028 - Bounded history writes

**Feature:** 0000018-bounded-history-writes
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-10T22:16:05Z

## Context

ADR-0023 chains one history write per sticky change on a per-canvas queue. A drag sends one transaction per frame, and each one costs a database write. Each insert also runs the cap delete. If PostgreSQL falls behind, the queue grows with no limit. The 0000009 security review filed this as finding S-003.

## Decision

- A queued update for one actor and sticky absorbs a later update for the same pair. It takes the later time, text, and kind.
- An update coalesces only when it comes under 5 s after the queued one. The stored entries then match the result with no coalescing.
- An add or a delete for a pair ends coalescing for that pair, so later updates queue behind it.
- Each canvas queue holds at most 1,000 writes (`HISTORY_QUEUE_CAP`). The recorder drops a new entry past the cap.
- The recorder logs `history-dropped` with the canvas id and `dropped: 1` at the first drop. When the queue empties, it logs the total of that burst.
- The Postgres store trims a canvas on its first insert after start, then on every 100th insert (`HISTORY_TRIM_EVERY`).
- A trim keeps the newest 9,901 rows, so the table never holds more than 10,000 rows per canvas.
- The memory store keeps its exact cap.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Trim to 10,000 every 100 inserts | Keeps more rows | Up to 10,099 rows | Breaks the 10,000 promise in `docs/agent-api.md` |
| A database trigger for the trim | No app counter | Runs on every insert again | Keeps the cost the backlog names |
| Block the edit while the queue is full | No dropped history | A slow database then stalls every editor | ADR-0023 says a write never blocks the edit |
| A queue cap with no coalescing | Less code | A long drag fills the cap with merges | Coalescing removes most of the load first |

## Consequences

**Positive:**
- Memory per canvas stays bounded when PostgreSQL lags.
- A long drag costs one write per queue turn, not one per frame.

**Negative:**
- An import of more than 1,000 stickies against a slow database loses history entries past the cap. The log names the count.
- Right after a trim, a full canvas holds 9,901 entries, not 10,000.

## Related ADRs

- ADR-0023 - amends
