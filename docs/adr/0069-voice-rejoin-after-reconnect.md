---
title: "ADR 0069: Voice rejoin after reconnect"
summary: "The voice manager hears the link status. It joins again on each return to connected, rebuilds links on a new peer id, and ends voice on a stop."
status: "proposed"
component: "canvas-web"
version: "0.24.8"
---
# ADR-0069 - Voice rejoin after reconnect

**Feature:** 0000053-voice-rejoin-after-reconnect
**Decided by:** agent
**Date:** 2026-12-12T08:24:31Z

## Context

The sync server closes each link when its token expires, about every 5 minutes. The close drops the person from the voice roster. The browser sent `voice-join` only once, so voice went silent while the panel still read joined. A stopped session (ADR-0066) also left the microphone open.

## Decision

- `VoiceTransport` gains an optional `onStatus`. `CanvasPage` passes `session.onStatus`.
- While joined, each return to `connected` sends `voice-join` with the view centre.
- A roster with a new `self` closes every old link, then the manager relinks.
- A `stopped` status ends voice with the `unavailable` error.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Close every link on each reconnect | No need to compare peer ids | A status change without a socket drop cuts live audio | Breaks links that still work |
| Keep the roster entry on the server across a reconnect | No client change | Needs a grace period and an identity across sockets | A larger server change for the same result |
| Leave voice on a reconnect and ask the person to join again | Clear state | Each token renewal ends the conversation | Voice would fail in any session over 5 minutes |

## Consequences

- Voice recovers on its own after each reconnect.
- A stopped page shows "Voice is unavailable", and the microphone stops.
- canvas-web moves to 0.24.8.

## Related ADRs

- ADR-0036 - related-to
- ADR-0066 - related-to
