---
title: "Discovery - 0000067-nudge-clamped-position"
summary: "Raw findings before the self-check for the nudge announcement fix."
---
# Discovery - 0000067-nudge-clamped-position

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000066 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #68 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.21`. canvas-web `0.24.19`.
- `handleMove` (`canvas-web/src/CanvasPage.tsx:281`) clamps both axes into the range of ADR-0080, then calls `updateSticky`.
- `handleMoveKey` announces `positionMessage(sticky, position)` with the unclamped position (`CanvasPage.tsx:308`).
- At x 1e8, ArrowRight leaves the sticky at 1e8 but announces x 100000010.
- An older sticky at x 2e8 jumps to 1e8 on ArrowRight, against the key. An arrow on one axis also snaps a far value on the other axis.
- `updateSticky` refuses any coordinate past the range, so a far axis cannot take a small step outward.
- The drag path calls the same `handleMove` through `StickyScene` `onMove`.
- Tests: `canvas-web/test/keyboard-move.test.tsx`.
- Constraining ADRs: ADR-0025 (keyboard move) and ADR-0080.
- Backlog: empty.
- Repo instructions: none.
