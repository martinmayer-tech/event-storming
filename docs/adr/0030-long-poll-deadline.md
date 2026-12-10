---
title: "ADR 0030: Long poll deadline"
summary: "The get_changes long poll checks a performance.now() deadline when its timer fires, and arms the timer again if it fired early."
status: "accepted"
component: "agent-mcp"
version: "0.13.1"
---
# ADR-0030 - Long poll deadline

**Feature:** 0000020-long-poll-early-wake
**Component:** agent-mcp
**Decided by:** agent
**Date:** 2026-12-10T23:01:31Z

## Context

`get_changes` waits up to `waitMs` for the next event. The wait ends on one `setTimeout`. A Node timer can fire a fraction of a millisecond before `performance.now()` reaches the deadline. One CI run measured 299.87 ms for a 300 ms wait. `src/agent-mcp/test/changes-tool.test.ts` failed about 1 run in 3.

## Decision

- `wait` stores a deadline from `performance.now()` when it starts.
- When the timer fires, `wait` compares the clock with the deadline. If time remains, it arms the timer again for the remaining time, rounded up to a whole millisecond.
- An event, access loss, or `close` still ends the wait at once.
- The test keeps its 300 ms lower bound.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Loosen the test to 295 ms | No code change | The tool still returns before `waitMs` | Hides a broken contract |
| Add 1 ms to every timer | One line | Still relies on timer accuracy | No guarantee by the clock |

## Consequences

**Positive:**
- A long poll with no event lasts at least `waitMs` on the `performance.now()` clock.

**Negative:**
- An early fire adds one more timer of at least 1 ms.

## Related ADRs

- ADR-0022 - related-to
- ADR-0024 - related-to
