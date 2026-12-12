# Design - 0000030-tutorial-voice-listener

## Feature
- Problem: the voice step completes when the learner joins voice, even alone. The fifth goal asks it to complete only when a second person hears the learner.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000029)
- Feature ID: 0000030-tutorial-voice-listener
- Discovery: see `plan/current/discovery.md`
- Version: 0.21.0 (minor bump from 0.20.0, a changed step check with no API or stored format change)

## Product Layer
- User stories:
  - US-001: As a learner in voice, my browser knows when a nearby person gets my audio, so the tutorial knows someone hears me
  - US-002: As a learner, I complete the voice step only when a second person hears me, so that I know proximity voice works
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands each story.
- Constraints: ADR-0036, ADR-0040, ADR-0041
- Integrations: the voice manager and the tutorial panel

## Architecture Layer
- Latency target: the step shows "Step complete" within 10 s of the second person joining near, in the browser test.
- Availability target: the voice step keeps **Skip step**.
- Scalability target: one `getStats` call per link each second while joined. A link count stays at most `MAX_VOICE_LINKS`.
- Security:
  - No route, no server change, and no new signal shape.
  - The check reads only local stats. A peer can't forge the heard state through the relay.
  - The tutorial never opens the microphone. Only **Join voice** does.
  - Data classification: internal.
- Data privacy: the heard state is a boolean in page memory. It names no person.
- Observability: standard defaults.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web:
    - `voice.ts`: `VoicePeerConnection` gains `getStats()`. While joined, the manager polls each connected link every `VOICE_HEARD_INTERVAL_MS` (1,000 ms). The joined state gains `heard`. It is true when the learner has Mute off and a connected link holds an audio `remote-inbound-rtp` record. A failed stats call counts as not heard. `onVoiceJoined` makes way for `isVoiceHeard` and `onceVoiceHeard`.
    - `tutorial.ts`: `TutorialActivity` gains `heard`. `voice-joined` leaves `TutorialEvent`. The `voice-nearby` step checks `activity.heard` and its text asks for a second person near.
    - `TutorialPanel.tsx` and `CanvasPage.tsx`: the page keeps the first `heard` state through `onceVoiceHeard` and passes it to the panel. Leave voice never undoes the step (P2 deviation, ADR-0043).
  - e2e: the tutorial spec runs two browsers with fake media in voice near each other.
- Dependency order: canvas-web, then e2e.
- Data ownership: canvas-web owns tutorial progress in localStorage. The heard state stays in page memory.
- Deployment: no migration and no Compose change.
- API versioning: not applicable

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In: the heard state, the activity field, the voice step check and text
- Out: server and signalling changes, a heard label in the voice panel
- Deferred: tutorial actions that survive a reload (row 0000031)

## Assumptions
- Browsers report `remote-inbound-rtp` for audio once the receiver sends RTCP reports. Chromium does so (P0 spike). Impact if wrong: the step needs **Skip step** in that browser.

## Risks
- A browser lacks `remote-inbound-rtp`: likelihood low, impact low. Mitigation: **Skip step** stays.
- The stats poll adds load: likelihood low, impact low. Mitigation: one call per link each second, only while joined.
- A lone learner can't complete the step: likelihood high, impact low. Mitigation: the step text explains the need, and **Skip step** stays.

## Dependencies
- Upstream: rows 0000025 and 0000029
- Downstream: row 0000031 stores step actions
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - heard-state | ravintio-implement | Voice manager stats poll |
| REQ-002 - voice-step-check | ravintio-implement | Step data and page wiring |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 12:39 AM UTC
