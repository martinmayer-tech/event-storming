# Design - 0000050-stopped-session-status

## Feature
- Problem: after sign-out stops the session, the status line keeps its last value. A failed sign-out leaves "Connected" on a canvas that no longer syncs.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000049)
- Feature ID: 0000050-stopped-session-status
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.6 (patch, a fix). The product goes to 0.24.6 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a signed-in person, I see that the canvas no longer syncs once sign-out has stopped it, so I never trust a dead link.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0016, ADR-0062
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: a failed sign-out never shows a live link
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: `ConnectionStatus` gains `stopped`. `destroy` sets it and tells each status listener before it clears them.
  - canvas-web: `refresh` does nothing after `destroy`, so a late provider event never changes the status.
  - canvas-web: the status line shows "Not syncing" with the class `status-stopped`.
- Dependency order: the session change, the page label, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the stopped state, its label and class, the guard in `refresh`, tests, and docs
- Out: turning off edit controls on a stopped canvas
- Deferred: none

## Assumptions
- "Not syncing" reads clearly beside the sign-out alert. Impact if wrong: a wording change later.

## Risks
- A browser test waits for one of the three old labels: likelihood low, impact low. Mitigation: no current flow stops a session while a test reads the status.

## Dependencies
- Upstream: row 0000046 (sign-out failure)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - stopped-session-status | ravintio-implement | Session state, page label, and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 07:25 AM UTC
