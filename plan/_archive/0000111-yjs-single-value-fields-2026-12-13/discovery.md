---
title: "Discovery - 0000111-yjs-single-value-fields"
summary: "Raw findings before the self-check for the multi-value map field bypass of the update check."
---
# Discovery - 0000111-yjs-single-value-fields

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000110 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #112 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.65`. board-model `0.16.7`.
- `src/sync-server/src/updateCheck.ts:136-151` runs `checkChangedStickies` from `src/board-model/src/schema.ts` on the shadow document.
- `checkStickyValue` and `checkCanvasRoot` read each field with `Y.Map.get`. For an item that holds several values, `get` returns the last one.
- A forged update can set a field to a `ContentAny` of several values or a `ContentString` of many characters. `Y.Map.set` always writes one value.
- A probe (hunt pass 13, `ycheck.mts`) hid 100 KB in a sticky `text` and in `canvas.phase`. The check passed, and the stored state grew past 100 KB. The same update passed `beforeSync`.
- `schema.ts:95-98` states that no writer can store unbounded extra data (S-005). ADR-0020 caps `text` at 500 characters.
- Backlog: empty.
- Repo instructions: none.
