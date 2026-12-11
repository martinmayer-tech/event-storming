# Design - 0000027-tutorial-eventstorming

## Feature
- Problem: the tutorial stops after the first timeline move. The fourth goal asks it to teach a whole eventstorming.com session on a real canvas.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000026)
- Feature ID: 0000027-tutorial-eventstorming
- Discovery: see `plan/current/discovery.md`
- Version: 0.18.0 (minor bump from 0.17.0, new steps and a stored format version)

## Product Layer
- User stories:
  - US-001: As a facilitator, I arrange the timeline and add people, systems, and hotspots, so that I can run a Big Picture session
  - US-002: As a modeller, I add commands, policies, read models, and aggregates in their phases, so that I learn the later formats
  - US-003: As an architect, I attach a technology note to a sticky, so that the map records how the system works
  - US-004: As a learner, I keep my place when the tutorial gains steps, so that an update costs no work
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0006, ADR-0024, ADR-0025, ADR-0037, ADR-0038
- Integrations: the session Yjs document

## Architecture Layer
- Latency target: a step shows "Step complete" within 1 s of the canvas change that completes it, in a local browser test.
- Availability target: the tutorial runs offline, as in 0000026.
- Scalability target: every step check over 2,000 stickies stays under 10 ms on average in the unit test.
- Security:
  - No route and no server data. The server keeps every role check.
  - The snapshot gains a note flag, never the note text.
  - Data classification: internal.
- Data privacy: no regulated data. Sign-out still clears every tutorial key.
- Observability: standard defaults.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web: `tutorial.ts` gains ten steps, a `section` per step, and `note` in the snapshot. `tutorialProgress.ts` stores version 2 with `stepId` and maps version 1. `TutorialPanel.tsx` shows the section.
  - e2e: a second tutorial test with two browsers
- Steps after `timeline`, before `finish`:
  1. `arrange-timeline` (Big Picture): two more domain events move at least 50 canvas units.
  2. `people-and-systems` (Big Picture): one new actor and one new external system.
  3. `hotspots` (Big Picture): one new hotspot.
  4. `process-modelling` (Process Modelling): the phase is Process Modelling.
  5. `commands` (Process Modelling): one new command.
  6. `policies` (Process Modelling): one new policy.
  7. `read-models` (Process Modelling): one new read model.
  8. `software-design` (Software Design): the phase is Software Design.
  9. `aggregates` (Software Design): one new aggregate.
  10. `technology-notes` (Technology): one sticky gains a technology note.
- Dependency order: canvas-web, then e2e.
- Data ownership: canvas-web owns tutorial progress in localStorage.
- Deployment: no migration and no Compose change.
- API versioning: not applicable

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In: ten steps, section names, the note flag, and progress version 2
- Out: collaboration steps (0000028), proximity steps (0000029), and walkthrough or reverse narrative steps
- Deferred: none

## Assumptions
- Two moved domain events show an arranged timeline - impact if wrong: a later row tightens the check
- Version 1 progress exists only from 0000026 - impact if wrong: an unknown index loads as no progress

## Risks
- A version 1 index points at a different step after the change: likelihood high, impact low. Mitigation: map version 1 through the six ids of 0000026.
- The kind for a step is outside the current phase palette: likelihood medium, impact medium. Mitigation: each phase step comes before its kinds.
- Sixteen steps feel long: likelihood medium, impact low. Mitigation: section names and **Skip step**.

## Dependencies
- Upstream: rows 0000010 and 0000026
- Downstream: rows 0000028 and 0000029 add more steps
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - big-picture-steps | ravintio-implement | Step data and checks |
| REQ-002 - process-design-steps | ravintio-implement | Step data and checks |
| REQ-003 - technology-note-step | ravintio-implement | Note flag in the snapshot |
| REQ-004 - stable-progress | ravintio-implement | Stored format version 2 |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 10:18 PM UTC
