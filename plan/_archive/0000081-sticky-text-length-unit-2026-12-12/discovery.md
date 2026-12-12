---
title: "Discovery - 0000081-sticky-text-length-unit"
summary: "Raw findings before the self-check for the sticky text length unit."
---
# Discovery - 0000081-sticky-text-length-unit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000080 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #82 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.35`. agent-mcp `0.16.7`.
- board-model counts sticky text and notes in UTF-16 code units (`schema.ts:42`, `schema.ts:52`, `index.ts:157`, `index.ts:162`).
- The browser forms use HTML `maxLength` (`StickyEditForm.tsx:93`, `CanvasPage.tsx:439`), which also counts UTF-16 units.
- The MCP schemas (`agent-mcp/src/schemas.ts:14`, `schemas.ts:26`) use zod `.max(500)`, which counts code points (ADR-0079).
- A probe (hunt pass 5, `mcplen.mts`) ran `add_sticky` against a real server. 250 emoji passed. 300 emoji passed the schema, and the server answered `400 invalid-sticky`.
- `openapi.yaml:1100` gives `StickyText` and `StickyNote` a JSON Schema `maxLength` of 500, which counts code points, with no unit.
- `docs/agent-mcp.md:105` and `docs/agent-api.md:136` say "500 characters".
- Constraining ADRs: ADR-0079 (chat counts code points), ADR-0029 (sticky body cap).
- Backlog: empty.
- Repo instructions: none.
