---
title: "Requirement: REQ-002 - Voice signalling"
summary: "The sync server keeps a voice roster in memory and relays signals between people in voice on one canvas."
status: "active"
version: "0.16.0"
---
# Requirement: REQ-002 - Voice signalling

**Feature:** 0000025-proximity-voice
**Source:** US-002
**Priority:** must-have

## User Story

As a collaborator, my browser finds and reaches near peers through the sync server, with no other service to sign in to.

## Functional Requirements
- Component: sync-server, in a new `src/voice.ts` and the `onStateless` hook of `src/index.ts`.
- A browser sends JSON stateless messages on its canvas connection:
  - `{"type": "voice-join", "x", "y"}` joins with the view centre.
  - `{"type": "voice-move", "x", "y"}` updates the view centre.
  - `{"type": "voice-leave"}` leaves.
  - `{"type": "voice-signal", "to", "signal"}` sends a signal to one peer. `signal` is a JSON object.
- The server keeps a roster per canvas in memory. A join gets a new random peer id and the verified name of the connection.
- On each join, move, leave, or close, the server pushes `{"type": "voice-roster", "self", "peers"}` to each connection in voice on the canvas.
  - `self` holds the receiver's peer id. `peers` lists `{ peerId, name, x, y }` for the others.
- The server relays a signal as `{"type": "voice-signal", "from", "signal"}` to the connection with peer id `to`, on the same canvas only.
- Limits:
  - At most 50 people in voice per canvas. Another join gets `{"type": "voice-error", "error": "voice-full"}`.
  - An agent connection gets `{"type": "voice-error", "error": "voice-refused"}` and never joins.
  - Each connection sends at most 100 voice messages per 10 s. A signal body holds at most 16 KiB as JSON.
  - The server drops a bad, unknown, oversized, or excess message and logs `voice-dropped` with the canvas id and a reason.
- A closed connection leaves voice. The roster never reaches a disk, the history, or the event stream.

## Acceptance Criteria
- [ ] AC-1: Join and roster
  - Given two person connections on one canvas and one on another canvas
  - When both on the first canvas send `voice-join`
  - Then each gets a `voice-roster` with its own peer id and the other as a named peer
  - And the connection on the other canvas gets nothing
- [ ] AC-2: Relay, move, and leave
  - Given two people in voice on one canvas
  - When one sends a signal to the other, then moves, then closes its connection
  - Then only the named peer receives the signal, with `from` set
  - And the other gets a roster with the new point, then a roster with no peers
- [ ] AC-3: Refusals and limits
  - Given an agent connection, a person not in voice, and a canvas with 50 people in voice
  - When each sends voice messages, including a 17 KiB signal, a signal to an unknown peer, and 101 messages in 10 s
  - Then the agent gets `voice-refused`, and the 51st join gets `voice-full`
  - And the server drops the rest, and no log line holds a signal body

## Dependencies
- REQ-001: `isChatPoint` for the points
- ADR-0023: verified names
- ADR-0036: voice design

## Input Validation

- [ ] Input source: Hocuspocus stateless messages from browsers
- [ ] Allowed character pattern: JSON with a known `type`. `x` and `y` pass `isChatPoint`. `to` is a peer id string of at most 64 characters.
- [ ] maximum length: 16 KiB per signal, and 100 messages per 10 s per connection
- [ ] Failure behaviour: drop the message and log `voice-dropped` with a reason
- [ ] Logging policy: logs name the canvas and the reason, never a signal body or a point
