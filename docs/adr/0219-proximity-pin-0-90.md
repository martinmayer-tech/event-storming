---
title: "ADR 0219: The proximity pin moves to 0.90.0, with speaking, levels, and turning"
summary: "The app pins the proximity service at e39c650, product 0.90.0 and contract 1.1.0, with SDK 0.90.0 in vendor/. The voice icons light from the speaking list and its levels, and people turn their icon with Q and E or the handle. The Chat and Voice panels name a service of another major version of the contract in plain words."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0219 - The proximity pin moves to 0.90.0, with speaking, levels, and turning

**Decided by:** human and agent. On 2026-12-31 the human asked to move the pin to e39c650, once the proximity repository merged contract 1.1.0. The agent chose the design below.
**Date:** 2026-12-31

## Context

ADR-0218 built the voice icons behind adapters, because SDK 0.88.1 had no speaking list, no level, and no way to turn. The proximity repository then shipped two versions:

- 0.89.0, contract 1.0.0, added a versioned contract. Its SDK ends a join with the new code `contract-mismatch` when the service speaks another major version.
- 0.90.0, contract 1.1.0, added `chat.speaking`, `chat.level(peerId)`, `chat.face(degrees)`, and an optional `facing` on each person. It also moved the service to `ws` 8.23.4.

Neither version breaks an app, and the app and the service update in either order.

## Decision

### The pin

- `docker-compose.yml` builds `proximity-server` from commit `e39c650735ff2ff756c3c5abe7b032d354a6dc36`. `vendor/proximity-client-0.90.0.tgz` replaces 0.88.1. The two change together, as ADR-0213 says.
- The package came from `pnpm --filter proximity-client run package` in a clone at the commit. Its `proximityContract` reads 1.1.0.
- The CI image cache key, the joint install job, and the guide's links all read the commit from `docker-compose.yml`, so they follow it.

### Speaking and levels

- The adapters of ADR-0218 now find `chat.speaking`, the `speaking` event, and `chat.level`. The cones light for this person and the voices that play on the page.
- The layer reads each level on every frame while someone speaks. It eases towards it with the rise of 60 ms and the fall of 250 ms.
- LiveKit decides who talks a few times a second. A muted person leaves the list.

### Turning

- `VOICE_FACING_ENABLED` is on. The own icon shows a handle on its front edge, and Q and E turn it in steps of 15 degrees. A polite message names the new heading once the keys settle.
- Each turn calls `chat.face(degrees)`, and leaving nearby voice calls `chat.face(null)`. The SDK limits how often it sends, so a drag may call it on each step. It sends the facing again after a reconnect.
- The service turns the person's own ears. Others hear them at full volume in front, 85% at the side, and 70% directly behind. Facing never changes who hears whom.
- Other pages draw a person by `person.facing` from the service, and fall back to the heading in awareness. The board rebuilds the icons on each change of the chat's people, so a new facing shows at once.
- The width of the cone stays fixed. It may later show how widely a voice carries.

### Another major version of the contract

- The space maps `contract-mismatch` to the status `mismatch`. The Voice and Chat panels then read "Voice and chat need an update before they work again. Tell the person who runs this board's server. Everything else on the board still works."
- The page keeps trying again in the background, as for a full space. An update of the server ends a mismatch with no reload.

### Tests

- A unit fake of the chat holds `speaking`, `level`, and `face`. The board test checks that a new `person.facing` turns an icon.
- `voice-turning.spec.ts` turns an icon with Q and E, and checks that the other page sees the turn. It then waits for both cones to light from live voices, and a muted person goes dark.
- Chromium plays a voice-like fake microphone in that spec: a 140 Hz sawtooth that swells four times a second. LiveKit never counts Chromium's default beep as speech. The proximity repository's own test uses the same signal.
- The voice specs need Chromium's fake microphone, so Firefox and WebKit skip them, as before. The headphones test runs in all three.

## Alternatives

| Option | Why not |
|--------|---------|
| Stay on 0.88.1 | The cones stay faint and nobody can turn |
| Move to 0.89.0 first | It adds only the contract check, which 0.90.0 holds too |
| Stop retrying after a mismatch | An update of the server would then need a reload of every page |

## Consequences

- People see who talks, and how loud, on the board. They can turn away from a noisy group.
- A page with an old SDK and a service of a new major version says so plainly, instead of "unavailable".
- The SDK builds the speaking list in the page from LiveKit, so the cones light with an older service too. Until the live service runs 0.90.0, turning changes only what the person hears, and others draw them by their awareness heading.
