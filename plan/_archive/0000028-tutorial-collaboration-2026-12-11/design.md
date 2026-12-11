# Design - 0000028-tutorial-collaboration

## Feature
- Problem: the tutorial teaches the EventStorming session but none of the collaboration features. The fourth goal asks it to teach sharing, presence, and history by doing each step.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000027)
- Feature ID: 0000028-tutorial-collaboration
- Discovery: see `plan/current/discovery.md`
- Version: 0.19.0 (minor bump from 0.18.0, new steps with no API or stored format change)

## Product Layer
- User stories:
  - US-001: As a learner, I reach a Collaboration section after the technology step, so that I learn to work with others
  - US-002: As a canvas owner, I invite a person from the tutorial, so that I learn how to share a canvas
  - US-003: As a facilitator, I see a second person arrive in the presence list, so that I know who is in the session
  - US-004: As a learner, I open the edit history, so that I learn who changed what
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0023, ADR-0037, ADR-0038, ADR-0039
- Integrations: the share panel, the history panel, and the presence push of the session

## Architecture Layer
- Latency target: a step shows "Step complete" within 1 s of the event that completes it, in a local browser test.
- Availability target: the tutorial runs offline, as in 0000026. The collaboration steps need the server and keep **Skip step**.
- Scalability target: every step check over 2,000 stickies stays under 10 ms on average in the unit test.
- Security:
  - No route and no server data. The server keeps every role check.
  - Tutorial events hold a name only, such as `invite-sent`. They hold no email, name, or history text.
  - Data classification: internal.
- Data privacy: no regulated data. Events never reach storage.
- Observability: standard defaults.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web: `tutorial.ts` gains a `TutorialActivity` input with `people` and `events`, a third check argument, and four steps. `TutorialPanel.tsx` takes `people` and `events` props and counts only events since the step began. `SharePanel.tsx` reports a sent invite. `HistoryPanel.tsx` reports an opening. `CanvasPage.tsx` keeps the event list and counts persons in presence.
  - e2e: a tutorial test with two people
- Steps after `technology-notes`, before `finish`:
  1. `collaboration` (Collaboration): an intro with no check.
  2. `share-canvas` (Collaboration): an `invite-sent` event since the step began.
  3. `presence` (Collaboration): two or more persons in the presence list.
  4. `history` (Collaboration): a `history-opened` event since the step began.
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
- In: four steps, the activity input, panel events, and the person count
- Out: proximity chat and voice steps (0000029), agent token steps, and server changes
- Deferred: none

## Assumptions
- One presence entry per person, as ADR-0023 sets - impact if wrong: a second tab could complete the presence step
- Only the owner sees the invite form - impact if wrong: none, the server keeps the role check

## Risks
- A learner who is not the owner cannot invite: likelihood medium, impact low. Mitigation: the step text says so, and **Skip step** stays.
- A learner works alone and has nobody to invite: likelihood high, impact low. Mitigation: the step text names a second browser with another account, and **Skip step** stays.
- A reload clears the events of the current step: likelihood low, impact low. Mitigation: the learner repeats the action.

## Dependencies
- Upstream: rows 0000005, 0000009, 0000026, and 0000027
- Downstream: row 0000029 adds chat and voice events
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - collaboration-section | ravintio-implement | Step data and the activity input |
| REQ-002 - share-step | ravintio-implement | Share panel event |
| REQ-003 - presence-step | ravintio-implement | Person count |
| REQ-004 - history-step | ravintio-implement | History panel event |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 10:38 PM UTC
