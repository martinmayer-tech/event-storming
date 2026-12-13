---
title: "Discovery - 0000096-export-sticky-cap"
summary: "Raw findings before the self-check for the export sticky cap."
---
# Discovery - 0000096-export-sticky-cap

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000095 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #97 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.50`. board-model `0.16.5`.
- `parseCanvasJson` refuses a file with more than `MAX_IMPORT_STICKIES` (10,000) stickies (`canvasJson.ts:193`). ADR-0012 set the cap, with a 5 MB file cap.
- `exportCanvas` writes every sticky. No write path caps how many stickies a canvas holds.
- A probe (hunt pass 9, `export10k.mts`) imported 10,000 stickies and added one by REST. The export held 10,001, and its import into a fresh canvas got 400 `invalid-canvas-file`.
- The OpenAPI `CanvasFile` schema says every export imports again (ADR-0082). Its `stickies` hold `maxItems: 10000`, so the export answer breaks its own schema.
- The 5 MB file cap still bounds parse work. A minimal sticky takes about 120 characters, so 5 MB holds about 40,000.
- `importCanvas` writes in batches of 250 stickies, each under 1 MiB.
- No north-star limit names a sticky count. The performance bar uses 2,000 elements.
- Constraining ADRs: ADR-0012 (canvas JSON format), ADR-0082 (export clamps coordinates).
- Backlog: empty.
- Repo instructions: none.
