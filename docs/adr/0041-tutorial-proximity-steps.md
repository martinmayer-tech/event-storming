---
title: "ADR 0041: Tutorial proximity steps from chat and voice events"
summary: "The tutorial teaches proximity chat and voice with two new events, completed by the learner's own action."
status: "accepted"
component: "canvas-web"
version: "0.20.0"
---
# ADR-0041 - Tutorial proximity steps from chat and voice events

**Feature:** 0000029-tutorial-proximity
**Decided by:** agent
**Date:** 2026-12-11T23:00:25Z

## Context

ADR-0040 gave step checks an activity input with page events. Proximity chat (ADR-0035) and proximity voice (ADR-0036) leave no trace in the canvas document. A message or a voice link reaches only people within 1,000 canvas units, measured between view centres.

## Decision

- Three steps join before `finish` in a Proximity section: `proximity`, `chat-nearby`, and `voice-nearby`.
- `TutorialEvent` gains `chat-sent` and `voice-joined`. Neither holds message text.
- `ChatPanel` reports a message the server accepts through an optional `onSend` callback with no argument.
- `CanvasPage` records `voice-joined` through `onVoiceJoined` in `voice.ts`. It fires when the voice manager state moves into `joined`. The tutorial never opens the microphone.
- Each step completes on the learner's own action. A second person does not need to hear them.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Complete the voice step when someone is in the talking list | Proves proximity works | A lone learner cannot finish | The tutorial must work for one person |
| Add a callback to `VoicePanel` | Matches the chat panel | Misses a join from outside the panel | The manager state is the source of truth |
| Count a received chat message | Shows the reach | Depends on another person | A lone learner cannot finish |

## Consequences

**Positive:**
- Proximity chat and proximity voice each have a step.
- No server change and no stored format change.

**Negative:**
- A learner can finish the voice step without hearing anyone.

## Related ADRs

- ADR-0040 - related-to
- ADR-0035 - related-to
- ADR-0036 - related-to

## Revision

- 2026-12-12, feature 0000030-tutorial-voice-listener: ADR-0043 supersedes part of this decision. The voice step now completes when link stats show a listener, and `voice-joined` leaves `TutorialEvent`.
