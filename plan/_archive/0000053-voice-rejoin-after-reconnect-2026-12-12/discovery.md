---
title: "Discovery - 0000053-voice-rejoin-after-reconnect"
summary: "Raw findings before the self-check for the voice rejoin after reconnect fix."
---
# Discovery - 0000053-voice-rejoin-after-reconnect

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000052 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `702d966` after PR #54 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.7`. `canvas-web` is at `0.24.7`.
- The test realm sets `accessTokenLifespan: 300`. The sync server closes each link when its token expires, so each browser reconnects about every 5 minutes.
- On a close, `release` in `sync-server/src/index.ts:302` removes the connection from the voice roster and pushes the change.
- The browser sends `voice-join` only inside `join()` (`voice.ts:398`). After a reconnect, the server drops each `voice-move` and `voice-signal` as `not-in-voice`.
- The panel still shows **Mute** and **Leave**, and the microphone stays open, while nobody hears the person.
- A repeat `voice-join` from a member already in the roster only moves it (`sync-server/src/voice.ts:180`). A new member gets a new peer id.
- Old links stay keyed by peer id. `relink` never reopens a link it holds, so a link the far side closed stays dead.
- `destroy` in `session.ts:401` stops the link but leaves the voice manager's timers and microphone running.
- `session.onStatus` reports `connected`, `reconnecting`, `offline`, and `stopped`. `VoiceTransport` carries no status today.
- Tests: `test/voice-manager.test.ts` drives the manager through a fake transport.
- Constraining ADRs: ADR-0036 (proximity voice), ADR-0066 (stopped status).
- Backlog: empty.
- Repo instructions: none.
