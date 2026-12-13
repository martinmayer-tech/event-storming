---
title: "Discovery - 0000113-yjs-sticky-list-content"
summary: "Raw findings before the self-check for list content inside a sticky map."
---
# Discovery - 0000113-yjs-sticky-list-content

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000112 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #114 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.67`. board-model `0.16.8`.
- A Yjs item with no `parentSub` inside a map is list content. `Y.Map` never reads it, and `Y.Map.set` never writes it.
- `src/sync-server/src/updateCheck.ts:95-106` maps such an item inside a sticky map to the sticky key. The list content rules cover only the `stickies` and `canvas` roots.
- `checkStickyValue` in `src/board-model/src/schema.ts` reads only keys, so it never sees the list content.
- A probe (hunt pass 14, `ylist.mts`) forged 100 KB of `ContentString`, `ContentAny`, and `ContentBinary` list content in a sticky. Each passed, and the stored state grew to 300,264 bytes. The `beforeSync` path also passed.
- ADR-0127 states that no update stores a value that `Y.Map.get` hides.
- Backlog: empty.
- Repo instructions: none.
