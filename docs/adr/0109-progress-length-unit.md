---
title: "ADR 0109: Progress length unit"
summary: "The progress check counts the step id and event names in code points, as the OpenAPI maxLength does."
status: "accepted"
component: "sync-server"
version: "0.18.19"
---
# ADR-0109 - Progress length unit

**Feature:** 0000093-progress-length-unit
**Decided by:** agent
**Date:** 2026-12-12T23:54:45Z

## Context

The `TutorialProgress` schema limits the step id to 64 and each event name to 32 with `maxLength`. JSON Schema counts `maxLength` in code points. `isProgressRecord` counted UTF-16 code units. So a step id of 40 emoji fit the schema and got 400 `invalid-body`.

## Decision

- `isProgressRecord` counts the step id and each event name in code points.
- The limits keep their numbers. The contract and the spec name the unit.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Name UTF-16 units in the spec, as ADR-0097 did | No code change | A schema tool still counts code points and sends a refused body | ADR-0097 matched a stored-data rule. These names have none. |
| Lower the spec limits to half | Every UTF-16 count fits | Refuses ASCII names that fit today | Breaks valid clients |

## Consequences

- A body that fits the schema passes the length checks.
- Chat, history excerpts, the progress step id, and event names count code points. Sticky text still counts UTF-16 units.
- sync-server moves to 0.18.19.

## Related ADRs

- ADR-0079 - related-to
- ADR-0097 - related-to
