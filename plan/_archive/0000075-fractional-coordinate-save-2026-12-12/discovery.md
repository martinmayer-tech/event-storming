---
title: "Discovery - 0000075-fractional-coordinate-save"
summary: "Raw findings before the self-check for the fractional coordinate save fix."
---
# Discovery - 0000075-fractional-coordinate-save

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000074 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #76 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.29`. canvas-web `0.24.23`.
- Hunt pass 4 rendered `StickyEditForm` in Chromium:
  - With x = 123.5, a text change and **Save** submitted nothing. The browser reported a step mismatch: "The two nearest valid values are 123 and 124."
  - With x = 123, **Save** submitted once.
- A drag at 125% zoom commits a fractional x, such as 120.80000000000001 (`dragHandler.ts`, `CanvasPage.tsx:292`). Agents and REST can also set fractional coordinates.
- The X and Y inputs (`StickyEditForm.tsx:106` and `:115`) set `min` and `max` but no `step`. The default step is 1, counted from `min`.
- `parseCoordinate` already checks each value as a finite number in range.
- Tests: `canvas-web/test/edit-move-delete.test.tsx` covers the edit form and its range.
- Constraining ADRs: ADR-0080 (edit form range).
- Backlog: empty.
- Repo instructions: none.
