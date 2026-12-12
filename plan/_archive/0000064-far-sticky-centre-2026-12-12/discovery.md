---
title: "Discovery - 0000064-far-sticky-centre"
summary: "Raw findings before the self-check for the far sticky fix."
---
# Discovery - 0000064-far-sticky-centre

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000063 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #65 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.18`. board-model `0.16.1`, sync-server `0.18.4`, agent-mcp `0.16.4`, canvas-web `0.24.18`.
- `viewport.ts` clamps every pan offset to 1e9 screen pixels (`MAX_OFFSET`, from 0000003).
- `centreOn` uses the same clamp. A scratch probe centred x 2e9 at scale 1, and the view centre showed 1,000,000,500.
- At scale 4 the reach ends near 2.5e8. At x 1e8 and scale 4, the probe centred the point exactly.
- Every sticky write path accepts any finite coordinate:
  - `addSticky` and `updateSticky` in board-model, which the browser and the REST routes call
  - `parseStickyInput` and `parseStickyPatch`, the REST body parsers
  - `parseCanvasJson`, for import in the browser, REST, and MCP
  - the MCP `coordinateSchema`
- A drag at scale 0.1 can reach world x near 1e10, past the reach at higher scales.
- The stored-document check (`schema.ts`) shares `coordinateReason` with the body parsers. It checks changed stickies only.
- The chat routes already bound their points at 1e10 (ADR-0035).
- Tests: `board-model/test/*`, `sync-server/test/canvas-api.test.ts`, `agent-mcp/test/sticky-tools.test.ts`, `canvas-web/test/keyboard-move.test.tsx`.
- Constraining ADRs: ADR-0012 (canvas JSON), ADR-0024, ADR-0025 (keyboard pan and zoom).
- Backlog: empty.
- Repo instructions: none.
