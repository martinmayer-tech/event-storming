---
title: "Discovery - 0000051-chat-spec-position-race"
summary: "Raw findings before the self-check for the chat spec position race."
---
# Discovery - 0000051-chat-spec-position-race

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000050 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `1b0ea85` after PR #52 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.6`. `e2e` is at `0.24.1`.
- `src/e2e/tests/chat.spec.ts:95` presses Shift+ArrowRight 6 times to move Carol 1,200 units away.
- The spec presses the keys once the **Add sticky** button shows. The PixiJS scene starts later, after an async `init`.
- `StickyScene.tsx:646` applies a view key only when `controls` exists. Before the scene starts, the region drops each key.
- A dropped pan leaves Carol at the origin, so she lists Alice's message as near. The 0000049 P3 run failed `chat.spec.ts:125` this way.
- The roadmap row blamed the server. The chat filter runs in the browser, in `ChatPanel.tsx:89`, against the local view centre.
- `voice.spec.ts:83` pans Carol the same way and carries the same race.
- `ZoomControls.tsx` disables **Reset view** until the scene runs (`CanvasPage.tsx:423`, `ready={controls !== null}`).
- Constraining ADRs: ADR-0035 (chat spec), ADR-0036 (voice spec).
- Backlog: empty.
- Repo instructions: none.
