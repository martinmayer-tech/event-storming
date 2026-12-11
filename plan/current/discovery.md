---
title: "Discovery - 0000026-tutorial-engine"
summary: "Raw findings before the self-check for the tutorial engine."
---
# Discovery - 0000026-tutorial-engine

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000025 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` holds `origin/main` at `1d05c1b` plus the fourth-goal commits |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.16.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks for a tutorial panel on a real canvas. The panel checks each step against the canvas state and teaches chaotic exploration of domain events.
- The app has no tutorial or help. `CanvasPage` (`src/canvas-web/src/CanvasPage.tsx`) holds the header panels: presence, phase, pain points, history, chat, voice, and share.
- The canvas state lives in the Yjs document. `listStickies` and `phaseOf` in `@event-storming/board-model` read it. `CanvasPage` already observes the `stickies` map.
- The server schema check allows only `phase` on the canvas root (ADR-0024). A tutorial key in the document needs a schema change.
- The phase select offers the Big Picture kinds: domain event, actor, external system, and hotspot. Big Picture is the default phase.
- Panels share focus handling in `usePanelFocus.ts`.
- `main.tsx` opens `/c/{canvasId}` or makes a new canvas id for `/`.
- Tests: Vitest with jsdom and Testing Library in `src/canvas-web/test`. Playwright specs in `src/e2e/tests`, with axe checks in `a11y.spec.ts`.
- Constraining ADRs: ADR-0006 (sticky kinds), ADR-0024 (phases and canvas root), ADR-0025 (keyboard), and ADR-0037 (tutorial split).
- Backlog: empty.
- Repo instructions: none.
