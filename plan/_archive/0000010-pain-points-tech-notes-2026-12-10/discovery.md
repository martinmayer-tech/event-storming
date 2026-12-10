---
title: "Discovery - 0000010-pain-points-tech-notes"
summary: "Raw findings before the self-check for hotspots as pain points, technology notes, and EventStorming phases."
---
# Discovery - 0000010-pain-points-tech-notes

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000009, 0000014, and 0000016 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `723a004` after PR #11 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.9.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The north star asks for EventStorming fidelity: "Pain points use hotspots. Technology notes attach to elements." It also asks that canvases follow the phases of eventstorming.com.
- `hotspot` already sits in `STICKY_KINDS` (`src/board-model/src/index.ts:14`), with its own colour and legend entry. Nothing gathers hotspots into a list of pain points.
- A sticky holds `id`, `kind`, `text`, `x`, `y`, and `createdAt` only. `checkStickyValue` refuses any other field (`src/board-model/src/schema.ts:47`). No sticky can hold a technology note.
- `checkRoots` refuses every Yjs root except `stickies` (`schema.ts:88`). No canvas-level setting exists, so a canvas has no phase.
- The canvas file has format version 1 (`src/board-model/src/canvasJson.ts:11`). Its parser drops unknown sticky fields.
- The sticky REST routes take `text`, `kind`, `x`, and `y` (`schema.ts:23`). `GET /stickies` has no filter.
- The history recorder of 0.9.0 records every change to the sticky map, so a note edit becomes an `update` entry with no extra work.
- Constraining ADRs:
  - ADR-0003: the Yjs document shape.
  - ADR-0007: a sticky with no kind reads as a domain event.
  - ADR-0020: the server checks every update against the schema.
  - ADR-0021 and ADR-0022: the agent REST API and the MCP server.
- Backlog: 0000015 and 0000018 stay open. Neither serves this row.
- Repo instructions: none.
