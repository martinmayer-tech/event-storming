# Design - 0000053-voice-rejoin-after-reconnect

## Feature
- Problem: a link reconnect drops the person from the voice roster. The panel still reads joined and the microphone stays open, but nobody hears them.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000052)
- Feature ID: 0000053-voice-rejoin-after-reconnect
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.8, and the product 0.24.8.

## Product Layer
- User stories:
  - US-001: As a person in voice, I stay in voice after the link reconnects, so a token renewal never cuts a conversation for good.
  - US-002: As a person in voice whose session stops, I see that voice ended, so my microphone never stays open for nobody.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0036, ADR-0066
- Integrations: none

## Architecture Layer
- Latency target: voice relinks within the 10 s link target of ADR-0036 after the canvas link returns
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged. The server still checks each signal against the roster.
- Data privacy: the microphone stops once the session stops
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `VoiceTransport` gains an optional `onStatus`. The voice manager sends `voice-join` again when the status returns to `connected`. A roster with a new `self` closes every old link first. A `stopped` status ends voice with "Voice is unavailable".
- Dependency order: the manager change, then the page wiring, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none. The messages stay as they are.

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `voice.ts`, the transport wiring in `CanvasPage.tsx`, their tests, and docs
- Out: server voice code, which already accepts a repeat join. Chat and History catch-up, row 0000054.
- Deferred: none

## Assumptions
- A repeat `voice-join` on a live socket keeps the same peer id. Impact if wrong: each status blip rebuilds the links.

## Risks
- A status blip without a socket drop rebuilds links: likelihood low, impact low. Mitigation: links close only when `self` changes.

## Dependencies
- Upstream: rows 0000025 (voice) and 0000050 (stopped status)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - voice-rejoin | ravintio-implement | Manager change |
| REQ-002 - voice-stop | ravintio-implement | Manager change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 08:24 AM UTC
