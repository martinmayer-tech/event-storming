---
title: "Discovery - 0000066-far-sticky-export"
summary: "Raw findings before the self-check for the far sticky export fix."
---
# Discovery - 0000066-far-sticky-export

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000065 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #67 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.20`. board-model `0.16.2`.
- The stored-document check accepts any finite coordinate, so a canvas may hold a sticky past 1e8 from before ADR-0080.
- A scratch probe put a sticky at x 2e8 into a document. `checkChangedStickies` passed it.
- `parseCanvasJson(serialiseCanvas(exportCanvas(doc)))` then failed with "sticky 1 has invalid coordinates", so nothing imported.
- `exportCanvas` (`board-model/src/canvasJson.ts:47`) copies each coordinate as stored.
- Callers: the page **Export** button (`canvas-web/src/CanvasJsonControls.tsx:45`) and `GET /export` (`sync-server/src/canvasApi.ts:575`), which MCP `export_canvas` calls.
- Tests: `board-model/test/canvas-json.test.ts`, `board-model/test/sticky-note.test.ts`, `canvas-web/test/canvas-json-controls.test.tsx`, `canvas-web/test/delete-undo.test.tsx`.
- Constraining ADRs: ADR-0012 (canvas JSON) and ADR-0080 (coordinate range).
- Backlog: empty.
- Repo instructions: none.
