---
title: "ADR 0012: Canvas JSON format and merge import"
summary: "board-model owns a versioned JSON format for a canvas. Export runs in the browser, and import merges stickies by id after full validation."
status: "proposed"
component: "board-model"
version: "0.4.0"
---
# ADR-0012 - Canvas JSON format and merge import

**Feature:** 0000004-persistence-export
**Component:** board-model
**Decided by:** agent
**Date:** 2026-12-09T05:15:20Z

## Context

The north star asks that each canvas exports to and imports from JSON. Other people and, later, agents read and write these files, so the format needs a version. A file comes from outside, so import must check every field. Collaborators may edit the canvas while someone imports.

## Decision

- board-model owns the format. A file holds `format` set to `eventstorming-canvas`, `version` set to 1, `canvasId`, `exportedAt`, and a `stickies` array.
- Each sticky holds `id`, `kind`, `text`, `x`, `y`, and `createdAt`, in `listStickies` order.
- `parseCanvasJson` checks the whole file before any write. It caps a file at 5 MB and 10,000 stickies. It applies the board-model field rules and rejects duplicate or malformed ids.
- `importCanvas` merges in Yjs transactions of 250 stickies. Each transaction becomes one sync message, so each stays far below the 1 MiB server cap. It adds each sticky whose id is absent and keeps its id and creation time. It skips an id the canvas already holds.
- canvas-web runs export and import in the browser with **Export JSON** and **Import JSON** buttons. The server gains no HTTP endpoint in this row.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Import replaces the canvas | Gives an exact restore | Deletes the work of every collaborator at once | Too destructive on a shared canvas |
| Import gives every sticky a new id | No id clash | A repeat import duplicates every sticky | The north star forbids duplicated stickies |
| Export the raw Yjs update as base64 | Exact CRDT state | Nobody can read or edit the file | Fails the exchange purpose |
| A server endpoint for export and import | Agents could call it | Adds an unauthenticated surface before row 0000005 | Row 0000007 adds the agent API with tokens |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Adds the format, `exportCanvas`, `parseCanvasJson`, and `importCanvas` |
| canvas-web | Adds the **Export JSON** and **Import JSON** buttons and the import status |

## Consequences

**Positive:**
- A repeat import changes nothing, and collaborators keep their edits.
- A person can read and edit an exported file.

**Negative:**
- Import cannot restore a deleted sticky over a newer canvas state by design.
- A file that edits a sticky with a known id has no effect on that sticky.

**Risks:**
- A failure between batches leaves part of a file imported. A repeat import adds the rest, because it skips known ids.
- A later schema change needs version 2 of the format and a reader for version 1.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0007 - depends-on
