---
title: "Discovery - 0000088-export-case-variant-ids"
summary: "Raw findings before the self-check for export case-variant ids."
---
# Discovery - 0000088-export-case-variant-ids

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000087 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #89 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.42`. board-model `0.16.3`.
- `exportCanvas` in `canvasJson.ts:57` writes every stored sticky key as it stands.
- `parseCanvasJson` lowercases each id and refuses a file with two case variants as a duplicate (ADR-0077).
- An import before ADR-0077 could store both `AAAA…` and `aaaa…`. The Yjs schema still accepts either case.
- A probe (hunt pass 7, `caseexport.mts`) wrote both case variants over Yjs. Export answered 200 with both ids. Import of that file answered 400 `invalid-canvas-file`.
- ADR-0063 states that every file export writes within the import limits imports again.
- `findSticky` in `canvasApi.ts:390` returns the first case variant in `listStickies` order.
- Constraining ADRs: ADR-0063 (round trip), ADR-0077 (id case), ADR-0082 (far sticky export).
- Backlog: empty.
- Repo instructions: none.
