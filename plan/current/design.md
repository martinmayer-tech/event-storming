# Design - 0000025-proximity-voice

## Feature
- Problem: collaborators near each other on the canvas can chat in text but cannot talk. The human's proximity chat experiment asks for voice by place on the board.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000024)
- Feature ID: 0000025-proximity-voice
- Discovery: see `plan/current/discovery.md`
- Version: 0.16.0 (minor bump from 0.15.0, a new route, new stateless messages, a new panel, and a new Compose service)

## Product Layer
- User stories:
  - US-001: As a collaborator in voice, I connect only to people in voice near my view, so that board distance works like room distance
  - US-002: As a collaborator, my browser finds and reaches near peers through the sync server, with no other service to sign in to
  - US-003: As a collaborator behind a strict network, my browser reaches peers through a TURN relay with a short-lived credential
  - US-004: As a collaborator, I join, mute, and leave voice in a panel, by mouse or keyboard, and see who I talk with
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0013, ADR-0019, ADR-0023, ADR-0035
- Integrations: Hocuspocus stateless messages, WebRTC in the browser, and coturn

## Architecture Layer
- Latency target: two near browsers on one machine reach the WebRTC `connected` state within 5 s of the second join.
- Availability target: the voice roster lives in memory. A server restart or a reload leaves voice by design.
- Scalability target: at most 50 people in voice per canvas. Each browser holds at most 6 peer links. Each connection sends at most 100 voice messages per 10 s.
- Security:
  - Joining voice needs a Hocuspocus connection to the canvas, so it needs canvas access. Every person role may join. An agent connection may not.
  - The server makes each peer id and names each peer from verified data only, as presence does (ADR-0023).
  - The server relays a signal only to a peer in voice on the same canvas. It checks each message shape and caps a signal at 16 KiB.
  - The ICE route serves persons only. Its TURN credential lasts 1 hour and comes from a shared secret through an HMAC. The secret never leaves the server or coturn.
  - The microphone opens only after the person presses **Join voice**.
  - Data classification: internal. The roster holds display names and view centres. Audio stays between browsers.
- Data privacy: no component records audio. The roster never reaches a disk or a log.
- Observability: the server logs a refused voice message with the canvas id and a reason, never a signal body.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, Hocuspocus 4.10, React 19, WebRTC in the browser, coturn / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - board-model: the voice range constants and a function that picks the peers a browser links to
  - sync-server: a voice roster in memory, the `onStateless` handler, the `voice-roster` and `voice-signal` pushes, the ICE route, and the TURN settings
  - canvas-web: a voice panel and a peer manager over `RTCPeerConnection`, fed by the view centre
  - e2e: a browser test with fake media devices, two near browsers, and one far browser
  - Compose: a `coturn` service and the sync server TURN variables
- Dependency order: board-model, then sync-server, then canvas-web and Compose, then e2e.
- Data ownership: sync-server owns the voice roster, in memory only.
- Deployment: a new Compose service and 2 sync server variables. No migration.
- API versioning: the new route joins `/api/v1`. The change adds and breaks nothing.

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/agent-mcp/
- src/e2e/
- docs/
- deploy/
- docker-compose.yml
- product.yml
- README.md
- .github/workflows/

## Scope
- In:
  - Audio between people in voice, peer to peer, with a TURN relay as fallback
  - A range of 1,000 canvas units to link and 1,200 to drop, with at most 6 peers per browser
  - Join, mute, unmute, and leave, with a list of the people linked
  - The ICE route and a coturn service in Compose
- Out: video, screen sharing, voice for agents, recording, transcripts, a media server, and volume by distance
- Deferred: none

## Assumptions
- A mesh of at most 6 links per browser carries a near group - impact if wrong: a later row adds a media server
- The local coturn default secret serves local runs only - impact if wrong: a deployment that keeps it lets others use its relay

## Risks
- A peer reads the IP address of another peer from ICE candidates: likelihood high, impact low. Mitigation: only people with canvas access who joined voice get candidates. The panel says that voice links browsers directly.
- A client floods signals: likelihood medium, impact medium. Mitigation: 100 messages per 10 s per connection, and 16 KiB per signal.
- Links flap at the edge of the range: likelihood medium, impact low. Mitigation: link within 1,000 and drop past 1,200.

## Dependencies
- Upstream: rows 0000009 (presence) and 0000024 (the near radius and the view centre)
- Downstream: none
- Approved dependencies: the `coturn/coturn` container image, which the north star lists

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - voice-range | ravintio-implement | Shared range rules and peer choice |
| REQ-002 - voice-signalling | ravintio-implement | Roster, relay, pushes, and limits on the server |
| REQ-003 - ice-servers | ravintio-implement | One REST route, TURN credentials, and the coturn service |
| REQ-004 - voice-panel | ravintio-implement | Browser panel, peer manager, and the browser test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 04:38 AM UTC
