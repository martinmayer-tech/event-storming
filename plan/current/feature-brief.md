---
title: "Feature Brief - Proximity voice"
summary: "People near each other on the canvas talk by voice over WebRTC, with signalling through the sync server and coturn in Docker Compose."
status: "approved"
version: "0.16.0"
---
# Feature Brief - Proximity voice

**Feature ID:** 0000025-proximity-voice

## Business Goal

The human's proximity chat whiteboard experiment lets people who work near each other on a board talk. Row 21 added text chat. This row adds voice. A person joins voice by choice. Their browser then connects by WebRTC to the people in voice near their view. Audio flows between browsers and never through the sync server.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Voice range | As a collaborator in voice, I connect only to the people in voice near my view, so that distance on the board works like distance in a room | must-have | 1 |
| Voice signalling | As a collaborator, my browser finds and reaches near peers through the sync server, with no other service to sign in to | must-have | 1 |
| ICE servers | As a collaborator behind a strict network, my browser reaches peers through a TURN relay with a short-lived credential | must-have | 1 |
| Voice panel | As a collaborator, I join, mute, and leave voice in a panel, by mouse or keyboard, and see who I talk with | must-have | 1 |

## Waves

One wave. The panel needs the signalling and the ICE route.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `board-model` | The voice range rules: join within 1,000 canvas units, drop past 1,200, and at most 6 peers |
| `sync-server` | A voice roster in memory, a relay for signals to one peer, the roster push, and `GET /api/v1/canvases/{canvasId}/voice/ice-servers` |
| `canvas-web` | A voice panel and a peer manager over `RTCPeerConnection` |
| `e2e` | Two near browsers connect by voice, and a far browser does not |
| Compose | A coturn service, and the TURN settings of the sync server |

### Data Ownership

- `sync-server` owns the voice roster. It keeps it in memory only. Audio never reaches it.

### Integration Points

- Browsers send voice messages to the sync server as Hocuspocus stateless messages. The server relays each signal to one named peer on the same canvas.
- Browsers fetch ICE servers from the sync server. coturn checks the credential with the shared secret.

## Stack

No new library. WebRTC is part of the browser. coturn joins Docker Compose, as the north star lists.

## Scope Boundaries

### In Scope

- Audio only, peer to peer, between people in voice.
- A range of 1,000 canvas units to connect and 1,200 to drop, with at most 6 peers per browser.
- Join, mute, unmute, and leave.

### Out of Scope

- Video and screen sharing.
- Voice for agents, which hold no audio device.
- Recording, transcripts, and a media server.
- Volume that fades with distance.
