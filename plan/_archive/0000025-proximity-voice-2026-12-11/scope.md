---
title: "Scope - Proximity voice"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.16.0"
---
# Scope - Proximity voice

**Feature:** 0000025-proximity-voice
**Version:** 0.16.0

## In Scope

- Voice range rules in board-model: link within 1,000 canvas units, drop past 1,200, and at most 6 peers (REQ-001).
- A voice roster in sync-server memory with at most 50 people per canvas (REQ-002, ADR-0036).
- Stateless messages `voice-join`, `voice-move`, `voice-leave`, and `voice-signal` from browsers, and pushes `voice-roster`, `voice-signal`, and `voice-error` (REQ-002).
- A limit of 100 voice messages per 10 s per connection, and 16 KiB per signal (REQ-002).
- The route `GET /api/v1/canvases/{canvasId}/voice/ice-servers` in the OpenAPI file, with a 1-hour TURN credential (REQ-003).
- A coturn service in `docker-compose.yml` and the sync server TURN variables (REQ-003).
- A voice panel behind a **Voice** button, with join, mute, unmute, leave, a list of linked people, and a note (REQ-004).
- A peer manager over `RTCPeerConnection` in canvas-web (REQ-004).
- A Playwright test with fake media devices, two near browsers, and a far browser (REQ-004).

## Out of Scope

- Video and screen sharing.
- Voice for agents and MCP voice tools.
- Recording, transcripts, and a media server.
- Volume that fades with distance.
- Voice that survives a reload or a server restart.

## Deferred

- None.
