---
title: "Requirement: REQ-004 - Voice panel"
summary: "A browser voice panel joins, mutes, and leaves voice, and a peer manager links to near peers over WebRTC."
status: "active"
version: "0.16.0"
---
# Requirement: REQ-004 - Voice panel

**Feature:** 0000025-proximity-voice
**Source:** US-004
**Priority:** must-have

## User Story

As a collaborator, I join, mute, and leave voice in a panel, by mouse or keyboard, and see who I talk with.

## Functional Requirements
- Component: canvas-web.
- `session.ts` parses the `voice-roster`, `voice-signal`, and `voice-error` pushes, and drops a message of a bad shape. It sends voice messages through the provider.
- `voiceApi.ts` fetches the ICE servers with the OIDC token, as `chatApi.ts` does.
- `voice.ts` holds the peer manager.
  - It opens the microphone at join with `getUserMedia({ audio: true })` and sends `voice-join` with the view centre.
  - On each roster, it calls `chooseVoiceLinks`. It opens an `RTCPeerConnection` for each new link and closes each dropped one.
  - The offerer side from `isVoiceOfferer` sends the offer. Both sides relay ICE candidates through `voice-signal`.
  - Every 500 ms it reads the view centre and sends `voice-move` when the centre moved 50 canvas units or more.
  - Leave sends `voice-leave`, closes every link, and stops every track.
- A **Voice** button opens `VoicePanel`, a region named "Voice".
  - A note reads "Voice links your browser directly to people in voice near your view. Nobody records it."
  - Before join, the panel shows **Join voice**. The microphone stays closed.
  - After join, it shows **Mute** with `aria-pressed`, and **Leave voice**.
  - A list named "Talking with" shows each linked person whose link reached `connected`. An empty list reads "Nobody nearby in voice".
  - Errors read "Microphone blocked", "Voice is full", or "Voice is unavailable".
  - Each link plays through an `audio` element with no controls.

## Acceptance Criteria
- [ ] AC-1: The panel before join
  - Given a signed-in person on a canvas
  - When the person opens the voice panel
  - Then the note and **Join voice** show, and no microphone request runs
- [ ] AC-2: Join and link to near peers
  - Given two people near each other and one far, in browsers with fake media devices
  - When all three join voice
  - Then the two near browsers list each other under "Talking with" within 10 s, and the far browser reads "Nobody nearby in voice"
  - And axe-core finds no serious or critical violation with the panel open
- [ ] AC-3: Mute, leave, and errors
  - Given a joined panel with a fake peer manager
  - When the person presses **Mute**, then **Leave voice**, and a second panel gets a refused microphone and a `voice-full` push
  - Then mute turns the track off and sets `aria-pressed` to true, and leave stops every track
  - And the panels read "Microphone blocked" and "Voice is full"

## Dependencies
- REQ-001: `chooseVoiceLinks` and `isVoiceOfferer`
- REQ-002: the stateless messages
- REQ-003: the ICE route

## Input Validation

- [ ] Input source: the voice pushes and the ICE route body
- [ ] Allowed character pattern: peer ids up to 64 characters, names as text, and points through `isChatPoint`
- [ ] maximum length: 50 peers per roster
- [ ] Failure behaviour: the panel drops a push that fails a check
- [ ] Logging policy: raw value not logged
