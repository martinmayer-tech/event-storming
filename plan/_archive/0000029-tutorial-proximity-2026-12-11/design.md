# Design - 0000029-tutorial-proximity

## Feature
- Problem: the tutorial teaches sharing, presence, and history, but not proximity chat or voice. The fourth goal names both.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000028)
- Feature ID: 0000029-tutorial-proximity
- Discovery: see `plan/current/discovery.md`
- Version: 0.20.0 (minor bump from 0.19.0, new steps with no API or stored format change)

## Product Layer
- User stories:
  - US-001: As a learner, I reach a Proximity section after the history step, so that I learn how nearness works on the canvas
  - US-002: As a learner, I send a chat message to the people near my view, so that I learn proximity chat
  - US-003: As a learner, I join voice, so that I learn to talk with the people near me
- Acceptance criteria confirmed: 3 stories at brief level. P1 expands each story.
- Constraints: ADR-0035, ADR-0036, ADR-0038, ADR-0040
- Integrations: the chat panel and the voice manager

## Architecture Layer
- Latency target: a step shows "Step complete" within 1 s of the action that completes it, in a local browser test.
- Availability target: the proximity steps need the server and keep **Skip step**.
- Scalability target: every step check over 2,000 stickies stays under 10 ms on average in the unit test.
- Security:
  - No route and no server data.
  - Tutorial events hold a name only. They hold no message text.
  - The tutorial never opens the microphone. Only **Join voice** does.
  - Data classification: internal.
- Data privacy: no regulated data. Events never reach storage.
- Observability: standard defaults.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web: `tutorial.ts` adds `chat-sent` and `voice-joined` to `TutorialEvent`, a Proximity section, and three steps. `ChatPanel.tsx` takes an optional `onSend` callback. `CanvasPage.tsx` records `chat-sent` and records `voice-joined` when the voice manager state reaches `joined`.
  - e2e: a tutorial test with fake media
- Steps after `history`, before `finish`:
  1. `proximity` (Proximity): an intro with no check.
  2. `chat-nearby` (Proximity): a `chat-sent` event since the step began.
  3. `voice-nearby` (Proximity): a `voice-joined` event since the step began.
- Dependency order: canvas-web, then e2e.
- Data ownership: canvas-web owns tutorial progress in localStorage. Events stay in page memory.
- Deployment: no migration and no Compose change.
- API versioning: not applicable

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In: three steps, two events, and the finish text
- Out: a step that needs a listener, and server changes
- Deferred: none

## Assumptions
- A learner can finish alone - impact if wrong: a later row adds a listener step

## Risks
- A blocked microphone stops the voice step: likelihood medium, impact low. Mitigation: the panel shows "Microphone blocked", and **Skip step** stays.
- A learner expects a reply in chat: likelihood medium, impact low. Mitigation: the step text explains the 1,000-unit reach.

## Dependencies
- Upstream: rows 0000024, 0000025, and 0000028
- Downstream: none. This row completes the fourth goal.
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - proximity-section | ravintio-implement | Step data |
| REQ-002 - chat-step | ravintio-implement | Chat panel event |
| REQ-003 - voice-step | ravintio-implement | Voice manager event |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 11:00 PM UTC
