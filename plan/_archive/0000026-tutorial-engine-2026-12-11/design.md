# Design - 0000026-tutorial-engine

## Feature
- Problem: people new to EventStorming or to this app have no guide inside the app. The fourth goal asks for a tutorial that teaches by doing each step on a real canvas.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000025)
- Feature ID: 0000026-tutorial-engine
- Discovery: see `plan/current/discovery.md`
- Version: 0.17.0 (minor bump from 0.16.0, a new panel)

## Product Layer
- User stories:
  - US-001: As a person new to EventStorming, I follow steps that check my canvas work, so that I learn by doing
  - US-002: As a facilitator, I learn to set Big Picture, add domain events, and arrange them, so that I can start a session
  - US-003: As a collaborator, I open, follow, and close the tutorial by mouse or keyboard, so that every person can use it
  - US-004: As a learner, I reload the page and keep my step, so that an interruption costs no work
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0006, ADR-0014, ADR-0017, ADR-0024, ADR-0025, ADR-0037
- Integrations: the session Yjs document

## Architecture Layer
- Latency target: a step shows "Step complete" within 1 s of the canvas change that completes it, in a local browser test.
- Availability target: the tutorial runs offline, because it reads the local Yjs document only.
- Scalability target: one step check over 2,000 stickies takes under 10 ms in a unit test.
- Security:
  - The tutorial adds no route and no server data. The server keeps every role check.
  - Progress keys carry the signed-in subject and the canvas id. Sign-out clears every tutorial key.
  - Progress holds sticky ids and positions only, never sticky text.
  - Data classification: internal.
- Data privacy: no regulated data. Progress stays in the browser until sign-out or tutorial restart.
- Observability: standard defaults. The panel logs nothing.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web: `tutorial.ts` holds the step data and a pure check over a canvas snapshot. `tutorialProgress.ts` saves progress in localStorage. `TutorialPanel.tsx` shows the steps in the header.
  - e2e: a two-browser tutorial test and an axe check of the open panel
- Steps in this row:
  1. Welcome: what EventStorming and a Big Picture session are, with a link to eventstorming.com. The person presses Start.
  2. Big Picture: the canvas phase is Big Picture.
  3. First domain event: one new domain event since the step began.
  4. Chaotic exploration: four more new domain events since the step began.
  5. Arrange the timeline: one domain event moves at least 50 canvas units from its start position.
  6. Finish: a summary and the next sections.
- Dependency order: canvas-web, then e2e.
- Data ownership: canvas-web owns tutorial progress in browser localStorage.
- Deployment: no migration and no Compose change.
- API versioning: not applicable

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In:
  - The tutorial engine, the six steps, the Tutorial panel, and saved progress
  - Keyboard use and a live region for step completion
- Out: later EventStorming steps (row 24), collaboration steps (row 25), proximity steps (row 26), and an agent tutorial
- Deferred: none

## Assumptions
- A step may count work by any collaborator - impact if wrong: a later row filters by the local actor
- localStorage is available in supported browsers - impact if wrong: the tutorial runs without saved progress

## Risks
- A canvas change by another collaborator completes a step before the learner acts: likelihood medium, impact low. Mitigation: the step text says that group work counts.
- The panel crowds the header: likelihood medium, impact low. Mitigation: the panel opens on demand, as the other panels do.
- A check over 2,000 stickies slows the page: likelihood low, impact medium. Mitigation: the 10 ms unit target and the Performance gate.

## Dependencies
- Upstream: rows 0000002, 0000010, and 0000011
- Downstream: rows 24 to 26 add steps to the engine
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - tutorial-engine | ravintio-implement | Pure step checks with unit tests |
| REQ-002 - chaotic-exploration-steps | ravintio-implement | Step data over the engine |
| REQ-003 - tutorial-panel | ravintio-implement | React panel with keyboard and axe tests |
| REQ-004 - saved-progress | ravintio-implement | localStorage store with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 09:55 PM UTC
