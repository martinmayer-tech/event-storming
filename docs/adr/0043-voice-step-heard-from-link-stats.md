---
title: "ADR 0043: Voice step completes when link stats show a listener"
summary: "The voice manager reads WebRTC stats to learn that a nearby browser receives the learner's audio, and the voice step checks that state."
status: "superseded"
component: "canvas-web"
version: "0.21.0"
---
# ADR-0043 - Voice step completes when link stats show a listener

**Feature:** 0000030-tutorial-voice-listener
**Decided by:** agent
**Date:** 2026-12-12T00:40:34Z
**Status note:** ADR-0213 supersedes this decision. The voice step now completes once the browser plays the voice of another person nearby.

## Context

ADR-0041 completes the voice step when the learner joins voice, even alone. The fifth goal asks the step to complete only when a second person hears the learner. Audio flows browser to browser over WebRTC, and the sync server never sees it (ADR-0036). A receiving browser sends RTCP receiver reports for the audio it gets. The sending browser then lists an audio `remote-inbound-rtp` record in `getStats()`. A Chromium spike with fake media showed the record about 3 s after the link reached `connected`.

## Decision

- `VoicePeerConnection` gains `getStats()`.
- While joined, the voice manager calls `getStats()` on each connected link every `VOICE_HEARD_INTERVAL_MS`, 1,000 ms.
- The joined state gains `heard`. It holds true when Mute is off and a connected link lists an audio `remote-inbound-rtp` record. A failed stats call counts as not heard.
- `TutorialActivity` gains `heard`. Like `people`, it holds current state, not events. The `voice-nearby` step checks it.
- `CanvasPage` keeps the first heard state for the life of the page through `onceVoiceHeard`. Leave voice and Mute then never undo a finished voice step.
- `voice-joined` leaves `TutorialEvent`, and `onVoiceJoined` leaves `voice.ts`. Nothing else reads them.
- The step keeps **Skip step**, so a lone learner can still finish the tutorial.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A listener sends a `heard` acknowledgement through the signal relay | States the listener's view | Any peer can forge it, and it adds a signal shape | Local stats need no trust in a peer and no protocol change |
| Complete on a connected link | No polling | A connected link proves no audio arrived | It does not show that someone hears the learner |
| A `voice-heard` tutorial event | Matches the other proximity steps | A check sees only events since the step began, so it misses a listener found earlier | Current state survives the step change |
| Pass the live heard state to the step | No page state | Leave voice disables **Next** after the step completed | The step text tells the learner to leave voice |

## Consequences

**Positive:**
- The voice step proves that the learner's audio reached a second browser.
- No server change, no signal change, and no stored format change.

**Negative:**
- A lone learner must use **Skip step** for the voice step.
- The manager makes one stats call per link each second while joined.

## Related ADRs

- ADR-0041 - supersedes in part (the voice step check)
- ADR-0040 - related-to
- ADR-0036 - related-to
