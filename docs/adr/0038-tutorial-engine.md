---
title: "ADR 0038: Tutorial engine with local progress"
summary: "The tutorial checks each step against a canvas snapshot and keeps progress in browser localStorage, outside the Yjs document."
status: "proposed"
component: "canvas-web"
version: "0.17.0"
---
# ADR-0038 - Tutorial engine with local progress

**Feature:** 0000026-tutorial-engine
**Decided by:** agent
**Date:** 2026-12-11T21:55:47Z

## Context

The fourth goal asks for a tutorial inside the app. People learn by doing each step on a real canvas. Roadmap rows 0000027 to 0000029 add steps to the engine this row ships. The canvas root may hold only `phase` (ADR-0024). Local canvas copies live in IndexedDB per subject, and sign-out clears them (ADR-0017).

## Decision

- canvas-web owns tutorial progress. The server and the Yjs document hold none.
- A step is data: an id, a title, the instruction text, and an optional check. A step with no check needs only **Next**. A check is a pure function over the current canvas snapshot and the snapshot at step start.
- A canvas snapshot holds each sticky id, kind, and position, and the phase. It holds no sticky text.
- Progress lives in localStorage under `event-storming:tutorial:{subject}:{canvasId}`. It holds a format version, the step index, and the start snapshot.
- Sign-out removes every key that starts with `event-storming:tutorial:`.
- A done step shows "Step complete" as text and enables **Next**. The engine never moves on by itself.
- Work by any collaborator counts, because the checks read the shared canvas.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Progress in the Yjs document | Shared by the group and kept on the server | Needs a schema change to the canvas root. One person's progress moves for everyone. | ADR-0024 keeps the root to `phase`, and progress belongs to a person |
| Progress on the server per member | Follows the person across browsers | New table, migration, and routes for a learning aid | Cost outweighs value for this row |
| Checks on canvas totals, with no start snapshot | Simpler state | A canvas with earlier stickies passes steps at once | The tutorial must teach on any canvas |
| Auto-advance on a done step | Fewer clicks | Moves focus and text under a screen reader user | WCAG 2.2 AA and ADR-0025 favour user control |

## Consequences

**Positive:**
- The tutorial works offline and adds no server load or data.
- Later rows add a step as one data entry and one check.

**Negative:**
- Progress does not follow a person to another browser.
- A step can complete from another collaborator's work.

## Related ADRs

- ADR-0017 - related-to
- ADR-0024 - related-to
- ADR-0025 - related-to
- ADR-0037 - related-to
