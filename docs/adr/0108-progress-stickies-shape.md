---
title: "ADR 0108: Progress stickies shape"
summary: "The progress record check refuses a `start.stickies` item that is not an object, as the OpenAPI schema states."
status: "accepted"
component: "sync-server"
version: "0.18.18"
---
# ADR-0108 - Progress stickies shape

**Feature:** 0000092-progress-stickies-shape
**Decided by:** agent
**Date:** 2026-12-12T23:40:42Z

## Context

The `TutorialProgress` schema says each `start.stickies` item is an object. `isProgressRecord` checked only that the list is an array. A PUT with `[1, "x", null]` answered 204 and stored the record. canvas-web then dropped the record on load (ADR-0044).

## Decision

- `isProgressRecord` refuses a record whose `start.stickies` list holds a value that is not a plain object.
- The server still leaves the fields of each sticky to canvas-web.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Check each sticky field | Refuses every record canvas-web drops | Copies the canvas-web format into the server | ADR-0044 gives canvas-web the format |
| Loosen the spec to any item | No code change | The spec then allows records that canvas-web drops | Hides the error from the client |

## Consequences

- A client gets 400 `invalid-body` for a list the spec forbids.
- sync-server moves to 0.18.18.

## Related ADRs

- ADR-0044 - related-to
- ADR-0045 - related-to
