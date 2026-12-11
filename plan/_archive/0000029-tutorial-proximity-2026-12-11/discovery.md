---
title: "Discovery - 0000029-tutorial-proximity"
summary: "Raw findings before the self-check for the proximity chat and voice tutorial."
---
# Discovery - 0000029-tutorial-proximity

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000028 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `ca8943d` after PR #28 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.19.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks the tutorial to teach proximity text chat and proximity voice by doing each step.
- `src/canvas-web/src/tutorial.ts` holds 20 steps and the activity input of ADR-0040, with events `invite-sent` and `history-opened`.
- `ChatPanel.tsx` sends a message from the view centre with `api.sendChat`. Messages reach people whose view centre lies within `CHAT_RADIUS`, 1,000 canvas units.
- `VoicePanel.tsx` reads a `VoiceManager`. The manager state moves from `idle` to `joining` to `joined`, or to `error`. The microphone opens only on **Join voice**.
- `CanvasPage.tsx` builds the voice manager and passes it to `VoicePanel`.
- The voice browser spec runs Chromium with fake media devices.
- The finish step body says a later section covers proximity chat and voice.
- Constraining ADRs: ADR-0035, ADR-0036, ADR-0038, ADR-0039, and ADR-0040.
- Backlog: empty.
- Repo instructions: none.
