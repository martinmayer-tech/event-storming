# Design - 0000036-tutorial-progress-snapshot-size

## Feature
- Problem: on a canvas of about 2,470 stickies or more, each progress PUT fails with 400 `body-too-large`. Progress then stops following the person with no sign.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000035)
- Feature ID: 0000036-tutorial-progress-snapshot-size
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.23.2 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a learner on a large canvas, my tutorial step follows me to another browser, so that board size never stops my progress
  - US-002: As a learner, a resumed step checks my actions from the resume, so that old stickies never complete a step for me
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands each story.
- Constraints: ADR-0038, ADR-0044, ADR-0045, ADR-0049
- Integrations: the sync-server progress routes, unchanged

## Architecture Layer
- Latency target: the size check adds one `TextEncoder` pass per save.
- Availability target: unchanged
- Scalability target: progress syncs on canvases up to the 10,000-sticky import cap.
- Security: the server check and the 256 KiB cap stay as they are.
- Data privacy: a trimmed record holds less data than today.
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - canvas-web: `createSyncedTutorialProgress` sends a record over 256 KiB with `start.stickies` empty and `start.trimmed` true.
  - canvas-web: `parseProgressRecord` reads the flag into `startTrimmed`.
  - canvas-web: `pullTutorialProgress` keeps the browser start when a trimmed server record names the same step.
  - canvas-web: `TutorialPanel` takes a fresh start snapshot when it opens on a trimmed start, and saves it.
- Dependency order: the record trim, then the pull, then the panel, then docs.
- Data ownership: sync-server owns the stored record. canvas-web writes it through the route.
- Deployment: unchanged
- API versioning: the record keeps version 3. `start.trimmed` is an optional field that the server stores as sent.

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the trim, the flag, the pull merge, the fresh start on open, and docs
- Out: a smaller snapshot format, and any server change
- Deferred: none

## Assumptions
- A page loaded before this release never pulls a trimmed record, because the pull runs once at page start. Impact if wrong: that page counts every sticky as new on a trimmed step.

## Risks
- A fresh start on open completes a step at once on an unsynced canvas: likelihood low, impact low. Mitigation: the snapshot runs on open, after the person clicks, when the canvas has synced.

## Dependencies
- Upstream: rows 0000032 and 0000035
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - trimmed-server-record | ravintio-implement | Writer trim and record parse |
| REQ-002 - fresh-start-on-resume | ravintio-implement | Pull merge and panel snapshot |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 03:24 AM UTC
