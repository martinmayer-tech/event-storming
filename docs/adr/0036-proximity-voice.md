---
title: "ADR 0036: Proximity voice"
summary: "People in voice link by WebRTC to near peers, with signalling over Hocuspocus stateless messages and coturn as the TURN relay."
status: "partly superseded"
component: "sync-server"
version: "0.16.0"
---
# ADR-0036 - Proximity voice

**Feature:** 0000025-proximity-voice
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-11T04:38:05Z
**Status note:** ADR-0213 supersedes the voice links, the signalling, and the ICE route. Voice now runs in the proximity service. coturn stays as the relay for strict networks.

## Context

The human asks for voice between collaborators near each other on the canvas. The north star names the stack: WebRTC between browsers, signalling through the sync server, and coturn in Docker Compose. ADR-0035 put the near radius in `board-model`. The browser knows its view centre. The sync server handles no stateless message from a client yet.

## Decision

- A person joins voice by selecting **Join voice**. Only then does the browser ask for the microphone.
- The sync server keeps a voice roster per canvas in memory. Each entry holds a peer id from the server, the verified name, and the view centre.
- Browsers send voice messages as Hocuspocus stateless messages on the canvas connection: `voice-join`, `voice-move`, `voice-leave`, and `voice-signal`.
- The server pushes a `voice-roster` message to each browser in voice when the roster changes. It relays each `voice-signal` to one named peer on the same canvas. The relayed message has the form `{type: "voice-signal", from, signal}`.
- A browser links to at most the nearest 6 peers within 1,000 canvas units of its view centre. It drops a link past 1,200 units. `board-model` holds these numbers and the peer choice.
- Of two peers, the one with the lower peer id sends the offer, so both sides never offer at once.
- Every person role may join, viewers included, because voice does not change the canvas. An agent connection may not join. Agents hold no audio device, and text chat stays their channel.
- At most 50 people join voice per canvas. A join past that gets a `voice-error` push with `voice-full`.
- Each connection sends at most 100 voice messages per 10 s. A signal holds at most 16 KiB. The server drops a message past either limit and logs the reason.
- `GET /api/v1/canvases/{canvasId}/voice/ice-servers` serves people only, not agents. It returns the STUN and TURN URLs from `TURN_URLS`. With `TURN_SECRET` set, it adds a TURN username and credential that last 1 hour. The credential is the base64 HMAC-SHA1 of the username, as coturn's `use-auth-secret` mode checks.
- Compose runs `coturn/coturn` with `use-auth-secret` and a local default secret, as it does for the PostgreSQL password.
- Audio never passes through the sync server, and nothing records it. The roster stays off the history, the event stream, and the logs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A media server, such as an SFU | Scales past a small group, and hides peer addresses | Adds a service and a stack part the north star does not list | A near group stays small. The mesh needs no new part. |
| A separate signalling WebSocket | Keeps voice off the document connection | Needs a second socket, a second token check, and a second origin check | The Hocuspocus connection already proves canvas access |
| Every person in voice links to everyone in voice | No range logic | Breaks proximity, and the mesh grows with the canvas | The roadmap row asks for voice by distance |
| A fixed TURN username and password | Fewer moving parts | A long-lived secret in every browser | A 1-hour credential from a shared secret limits misuse |

## Consequences

**Positive:**
- People near each other talk with no new library and no audio on the server.

**Negative:**
- Peers on a direct link learn each other's network addresses. The panel says that voice links browsers directly.
- In a group of more than 6 people, each person hears only their nearest 6.
- Agents cannot join voice.

## Related ADRs

- ADR-0013 - related-to
- ADR-0023 - related-to
- ADR-0035 - related-to
