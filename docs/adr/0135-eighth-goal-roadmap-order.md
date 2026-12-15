---
title: "ADR 0135: Eighth goal roadmap order"
summary: "The agent orders the eighth-goal rows from small fixes to the load test."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0135 - Eighth goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-15T22:51:26Z

## Context

The human set an eighth goal on 2026-12-15. It lists the gaps from the seventh goal review. Some gaps need a person, such as sessions with real facilitators.

## Decision

- 0000121 runs first. The agent dropped 0000119, 0000120, and 0000122, because rows 0000035, 0000042, and 0000034 shipped them.
- 0000123 runs next.
- The load test, 0000124, runs after them, so it measures the fixed server.
- 0000125 prepares the usability kit. The human runs the sessions with real facilitators.
- The independent code review runs as a read-only hunt pass with a fresh subagent. Each finding becomes a roadmap row.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Load test first | Finds scale defects sooner | Results change after the server fixes | It would need a second run |
| Code review as one row | One PR | One large PR across components | Small rows ship and revert alone |
| Agent runs the usability sessions | No human work | The agent is no real facilitator | The goal asks for real facilitators |

## Consequences

**Positive:**
- Each row ships alone, and the load test measures the final server.

**Negative:**
- Usability findings arrive only after the human runs the sessions.
