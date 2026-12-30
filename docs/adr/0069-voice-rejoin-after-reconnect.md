---
title: "ADR 0069: Voice rejoin after reconnect"
summary: "The voice manager reads each change of the link status. It joins again on each return to connected, rebuilds links on a new peer id, and ends voice on a stop."
status: "superseded"
component: "canvas-web"
version: "0.24.8"
---
# ADR-0069 - Voice rejoin after reconnect

**Feature:** 0000053-voice-rejoin-after-reconnect
**Decided by:** agent
**Date:** 2026-12-12T08:24:31Z
**Status note:** ADR-0213 supersedes this decision. The proximity SDK reconnects voice by itself.

## Context

The sync server closes each canvas connection when its token expires, about every 5 minutes. The close drops the person from the voice roster. The browser sent `voice-join` only once, so voice went silent while the panel still read joined. A stopped session (ADR-0066) also left the microphone open.

## Decision

- `VoiceTransport` gains an optional `onStatus`. `CanvasPage` passes `session.onStatus`.
- While joined, the manager sends `voice-join` with the view centre on each return to `connected`.
- On a roster with a new `self`, the manager closes every old link and then relinks.
- A `stopped` status ends voice with the `unavailable` error. A later join on that session shows the same error.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Close every link on each reconnect | No need to compare peer ids | A status change without a socket drop cuts live audio | The peer id check finds a real drop and keeps working links open |
| Keep the roster entry on the server across a reconnect | No client change | Needs a grace period and an identity across sockets | A larger server change for the same result |
| Leave voice on a reconnect and ask the person to join again | Clear state | Each token renewal ends the conversation | Voice would fail in any session over 5 minutes |

## Consequences

- Voice recovers on its own after each reconnect.
- A stopped page shows "Voice is unavailable", and the microphone stops.
- canvas-web moves to 0.24.8.

## Related ADRs

- ADR-0036 - related-to
- ADR-0066 - related-to
