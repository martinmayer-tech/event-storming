---
title: "Discovery - 0000030-tutorial-voice-listener"
summary: "Raw findings before the self-check for the voice step that needs a listener."
---
# Discovery - 0000030-tutorial-voice-listener

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000029 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` based on `origin/main` at `40118b1` after PR #30, plus the fifth-goal roadmap commits |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.20.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks the voice step to complete only when a second person hears the learner.
- `src/canvas-web/src/tutorial.ts` step `voice-nearby` completes on the `voice-joined` event, so a lone learner completes it (0000029 P0 exchange "nearby").
- `CanvasPage.tsx` reports `voice-joined` through `onVoiceJoined` in `voice.ts`. No other code reads `voice-joined`.
- `TutorialPanel.tsx` slices the events from the step start. A step with a check offers **Skip step** while incomplete.
- `TutorialActivity` holds `people`, a current-state count, beside `events` (ADR-0040).
- `voice.ts` drives each link through `VoicePeerConnection`, a subset of `RTCPeerConnection` with no `getStats`. A link counts as talking once its state is `connected`.
- The sync server relays `voice-signal` payloads as opaque records. Audio never passes through it (ADR-0036).
- The voice and tutorial browser specs run Chromium with fake media devices, so each browser sends a test tone.
- Constraining ADRs: ADR-0036, ADR-0040, ADR-0041, and ADR-0042.
- Backlog: empty. `backlog-index.mjs --review` lists no stale entries.
- Repo instructions: none.
- Baseline: the first clean-clone run failed with `vitest: not found`, because the clone had no installed packages. The second run installs first and uses a local PostgreSQL 16, because Docker Hub and the ECR mirror refused the image pull.
