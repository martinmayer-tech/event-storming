---
title: "ADR 0088: History merge target"
summary: "An update merges only into an add or an update, never into a delete."
status: "proposed"
component: "sync-server"
version: "0.18.11"
---
# ADR-0088 - History merge target

**Feature:** 0000072-history-delete-merge
**Decided by:** agent
**Date:** 2026-12-12T17:59:00Z

## Context

The recorder merges an update into the same actor's last entry for that sticky within 5 s (ADR-0028). It never checked that entry's action. After another actor restored a deleted sticky, the deleter's next edit rewrote the delete entry. History then showed a delete with new text at a later time.

## Decision

- The recorder keeps the action of each actor's last entry per sticky.
- An update merges only into an add or an update.
- After a delete, the next update starts a new entry.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Clear the last entry on a delete | One line | Loses the delete time for any later check | Keeping the action reads more clearly |
| Merge only into an update | Stricter | Breaks the add-then-edit fold that ADR-0028 sets | An edit right after an add belongs to the add |

## Consequences

- A delete entry keeps its excerpt and time.
- An edit after a restore shows as its own update.
- sync-server moves to 0.18.11.

## Related ADRs

- ADR-0028 - related-to
