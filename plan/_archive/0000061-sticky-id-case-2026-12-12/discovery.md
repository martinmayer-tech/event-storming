---
title: "Discovery - 0000061-sticky-id-case"
summary: "Raw findings before the self-check for the sticky id case fix."
---
# Discovery - 0000061-sticky-id-case

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000060 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #62 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.15`. `board-model` is at `0.16.0`, and `sync-server` at `0.18.3`.
- `addSticky` makes ids with `crypto.randomUUID()`, which writes lower case.
- `canvasJson.ts` accepts an upper-case id through its `/i` pattern and stores it as written.
- Its duplicate check and `importCanvas` compare ids exactly. A file with `ABC…` and `abc…` imports both. A re-import in another case adds a second copy.
- `canvasApi.ts` lowercases the sticky id from the path. `findSticky` compares exactly, so an upper-case sticky answers 404 to get, update, and delete.
- `updateSticky` and `deleteSticky` look the key up exactly.
- `schema.ts` accepts an upper-case key, so a canvas may already hold one from an earlier import.
- Tests: `board-model/test/canvas-json.test.ts` and `sync-server/test/canvas-api.test.ts`.
- Constraining ADRs: ADR-0024 (canvas JSON format).
- Backlog: empty.
- Repo instructions: none.
