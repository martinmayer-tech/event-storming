---
title: "ADR 0110: Memory invite order"
summary: "The memory access store lists a re-invited email last, as the PostgreSQL store does."
status: "proposed"
component: "sync-server"
version: "0.18.20"
---
# ADR-0110 - Memory invite order

**Feature:** 0000094-memory-invite-order
**Decided by:** agent
**Date:** 2026-12-13T00:08:43Z

## Context

The PostgreSQL store lists invites by `invited_at`, then email. A re-invite sets a new `invited_at`, so the email moves to the end. The memory store kept invites in a Map. A re-invite kept the first Map position, so the two stores listed the same invites in different orders.

## Decision

- The memory store deletes the old invite before it sets the new one. The email then moves to the end of the Map.
- The access contract test checks the order on both stores.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Sort the memory list by time and email on read | Matches ties too | Sorts on every read | Ties in one millisecond do not matter for display |
| Keep the first invite time in PostgreSQL | Keeps the first place | Changes stored data and hides when the role changed | Needs a migration for no gain |

## Consequences

- The Share panel shows the same order with either store.
- sync-server moves to 0.18.20.

## Related ADRs

- ADR-0084 - related-to
- ADR-0099 - related-to
