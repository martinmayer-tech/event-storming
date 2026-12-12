---
title: "ADR 0047: Sixth goal roadmap order"
summary: "The agent orders the first continual improvement rows by risk to CI, data, and agents first."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0047 - Sixth goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-12T02:47:28Z

## Context

The human set a sixth goal on 2026-12-12: make continual improvement. The goal names no feature. The agent drew candidates from the fifth goal report and from a read-only review of the code. The review cites a file and line for each candidate. Each candidate fits one PR and needs no destructive schema change.

## Decision

The agent adds nine rows, 0000034 to 0000042, in this order:

1. 0000034 fixes the MCP start test flake first. Every later PR depends on green CI.
2. 0000035 adds a rate limit to the tutorial progress route. Any member can flood the database today.
3. 0000036 keeps the progress record under the 256 KiB cap. Progress fails silently on large canvases today.
4. 0000037 adds a request timeout to the MCP API client. A stalled server blocks agent tool calls today.
5. 0000038 logs storage error codes on the history and tutorial routes.
6. 0000039 adds a length limit and counter to the chat field.
7. 0000040 prunes empty entries from the chat store.
8. 0000041 adds undo for a person's own sticky delete. It is the largest row, so it runs after the small fixes.
9. 0000042 removes the empty argument from the coturn start. It has no user impact.

The agent adds further rows as each feature teaches it something. A review of the app follows the last row.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Undo first | Largest user-facing gain | Largest change, while CI still flakes | Small fixes ship value sooner with less risk |
| One row for all chat fixes | Fewer PRs | Mixes a server change and a client change | Thin slices ship a visible outcome each |
| Order by review rank alone | Follows the review | Leaves the CI flake behind other rows | A flaky CI slows every later row |

## Consequences

**Positive:**
- Each row ships one fix, and CI stays stable for the rows that follow.

**Negative:**
- Undo waits for seven smaller rows.

## Related ADRs

- ADR-0042 - related-to
- ADR-0045 - related-to
