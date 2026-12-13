---
title: "Discovery - 0000109-mcp-import-doc-example"
summary: "Raw findings before the self-check for the MCP guide import example."
---
# Discovery - 0000109-mcp-import-doc-example

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000108 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #110 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.63`. agent-mcp `0.16.11`.
- `docs/agent-mcp.md:139` shows an `import_canvas` call whose file holds only `version` and `stickies`.
- `src/board-model/src/canvasJson.ts:170-194` requires `format`, `canvasId`, and `exportedAt` too. The OpenAPI `CanvasFile` schema requires the same fields.
- A probe (hunt pass 12, `mcp1.mts`) sent the example. The server answered 400 `invalid-canvas-file`.
- `src/agent-mcp/test/docs.test.ts` holds the MCP guide guards.
- Backlog: empty.
- Repo instructions: none.
