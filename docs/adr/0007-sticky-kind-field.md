---
title: "ADR 0007: Sticky kind field"
summary: "Each sticky map gains an additive kind field. A sticky with no kind reads as a domain event. Update and delete operations join board-model."
status: "proposed"
component: "board-model"
version: "0.2.0"
---
# ADR-0007 - Sticky kind field

**Feature:** 0000002-eventstorming-stickies
**Component:** board-model
**Decided by:** agent
**Date:** 2026-12-09T02:52:09Z

## Context

Each sticky needs one of eight kinds (ADR-0006). Canvases from release 0.1.0 hold stickies with no kind. The schema crosses three components (ADR-0003). Hard Limit 3 asks for a migration proposal before any schema change.

## Decision

- Each nested sticky `Y.Map` gains a `kind` string field. The value is one of the eight ids in `STICKY_KINDS`.
- `listStickies` reads a sticky with no `kind` as `domain-event`. No code rewrites old stickies.
- `addSticky` takes an optional `kind`, with `domain-event` as its default.
- `updateSticky(doc, id, patch)` sets only the fields that change, in one transaction. It returns `false` for an unknown id.
- `deleteSticky(doc, id)` removes the key from the `stickies` map. It returns `false` for an unknown id.
- An unknown kind throws a `RangeError` and writes nothing.
- A delete wins over a concurrent field update, by `Y.Map` semantics.
- The migration proposal is `src/sync-server/docs/migrations/proposed-add-sticky-kind.md`. The change is additive.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Rewrite old stickies with an explicit kind on load | Every map holds a kind | A write on read races across clients and adds updates | The default on read needs no write |
| One `stickies` map per kind | Kind lookups need no filter | A kind change becomes a delete plus an add, which loses concurrent edits | Breaks field-level convergence (ADR-0003) |
| Replace the whole sticky map on update | Simple code | A concurrent edit to another field gets lost | Breaks field-level convergence |
| A tombstone flag in place of delete | Allows undo | Old stickies stay in the document forever | Undo belongs to the history row |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Adds the field, the default, and the update and delete operations |
| sync-server | Holds the new field in its documents. Its data contract gains it. |
| canvas-web | Reads and writes kinds through `board-model` |

## Consequences

**Positive:**
- Canvases from release 0.1.0 load with no migration step.
- Concurrent edits to different fields of one sticky still both survive.

**Negative:**
- Every reader must apply the default, so only `board-model` may read the raw map.

**Risks:**
- A client on release 0.1.0 ignores `kind` and shows every sticky as plain. The project runs only locally, so no old client stays in use.

## Related ADRs

- ADR-0003 - extends
- ADR-0006 - depends-on
