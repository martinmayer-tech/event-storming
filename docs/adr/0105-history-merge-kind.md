---
title: "ADR 0105: History merge kind"
summary: "A merged history entry takes the later sticky kind, as queued coalescing does."
status: "accepted"
component: "sync-server"
version: "0.18.17"
---
# ADR-0105 - History merge kind

**Feature:** 0000089-history-merge-kind
**Decided by:** agent
**Date:** 2026-12-12T22:50:00Z

## Context

The recorder merges an update into the same actor's latest entry within 5 s (ADR-0028, ADR-0088). The merge set the time and the excerpt but kept the first kind. Queued coalescing takes the later kind. So a merged entry could show a kind the sticky no longer had.

## Decision

- `mergeLatest` takes one change with the time, kind, and excerpt.
- Both stores set all three on the entry.
- The update writes the existing `sticky_kind` column. No schema change.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Add a kind argument at the end | Small diff | Two string arguments can swap unseen | One named object is safer |
| Never merge a kind change | Keeps each kind | More entries per edit burst | Breaks the bound that ADR-0028 sets |

## Consequences

- A merged entry matches the sticky after its latest merged change.
- Entries merged before this change keep their stored kind.
- sync-server moves to 0.18.17.

## Related ADRs

- ADR-0028 - related-to
- ADR-0088 - related-to
