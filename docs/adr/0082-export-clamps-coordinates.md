---
title: "ADR 0082: Export clamps coordinates"
summary: "A canvas export clamps each coordinate into the range of ADR-0080, so every export imports again."
status: "proposed"
component: "board-model"
version: "0.16.3"
---
# ADR-0082 - Export clamps coordinates

**Feature:** 0000066-far-sticky-export
**Decided by:** agent
**Date:** 2026-12-12T16:11:16Z

## Context

ADR-0080 bounds new and moved stickies to 1e8 either way but keeps older far stickies in the document. `exportCanvas` copied each coordinate as stored. So an export of a canvas with an older far sticky failed its own import, and nothing in the file imported.

## Decision

- `exportCanvas` clamps x and y into -1e8 to 1e8.
- The document keeps the stored coordinates. Only the file changes.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Import clamps instead of refusing | Files from other tools import too | Reverses the import rule of ADR-0080 one feature after it shipped | The export is the only source of such files in the app |
| Skip far stickies on export | No moved position | Loses stickies from the copy | A copy should hold every sticky |
| Leave the export as it is | No change | Every such export fails its import | Breaks the round trip |

## Consequences

- Every export imports again in full. A far sticky comes back at the range edge.
- An export can differ from `GET /stickies` for an older far sticky.
- board-model moves to 0.16.3.

## Related ADRs

- ADR-0012 - related-to
- ADR-0080 - related-to
