# Design - 0000031-tutorial-reload-events

## Feature
- Problem: a reload clears the actions of the current tutorial step, so the learner repeats a finished share, history, chat, or voice step.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000030)
- Feature ID: 0000031-tutorial-reload-events
- Discovery: see `plan/current/discovery.md`
- Version: 0.22.0 (minor bump from 0.21.0, a stored format that gains fields and still reads older records)

## Product Layer
- User stories:
  - US-001: As a learner, I reload the page after an action, so that the step I finished stays finished
  - US-002: As a returning learner, my saved step from an older version still loads, so that I keep my place
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands each story.
- Constraints: ADR-0038, ADR-0039, ADR-0040, ADR-0043
- Integrations: the tutorial panel and the progress store

## Architecture Layer
- Latency target: the step shows "Step complete" within 1 s of the panel opening after a reload.
- Availability target: a broken or full storage leaves the tutorial working from memory.
- Scalability target: a stored record holds at most 3 event names.
- Security:
  - No route and no server change.
  - The record holds event names and a boolean. It holds no text, email, or name.
  - The loader keeps only known event names, so a crafted record can't add a field.
  - Data classification: internal.
- Data privacy: no regulated data. Sign-out clears the record, as today.
- Observability: standard defaults.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React 19 with Vite, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web:
    - `tutorialProgress.ts`: version 3 adds `events`, the distinct `TutorialEvent` names since the step began, and `heard`. Version 1 and 2 records load with `events: []` and `heard: false`. The loader drops unknown names.
    - `TutorialPanel.tsx`: the step activity reads the stored events plus the page events since the step began, and `heard` from the prop or the record. The panel saves when a new event name or the heard state arrives. A step change resets `events` and keeps `heard`.
  - e2e: the tutorial spec reloads after **History** and finds the step complete.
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
- In: progress version 3, the panel merge and save, the older-record load
- Out: progress across browsers, server changes
- Deferred: progress on the sync server (row 0000032)

## Assumptions
- Event names are enough. No check counts repeats of one event. Impact if wrong: a later step needs a count field.

## Risks
- A save on each event writes often: likelihood low, impact low. Mitigation: the panel saves only when a new name or the heard state arrives.
- A version 3 record meets an older build: likelihood low, impact low. Mitigation: the older loader rejects version 3, so the learner restarts the tutorial.

## Dependencies
- Upstream: rows 0000028 to 0000030
- Downstream: row 0000032 stores this record on the sync server
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - saved-step-actions | ravintio-implement | Progress store and panel |
| REQ-002 - older-records | ravintio-implement | Loader change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 01:16 AM UTC
