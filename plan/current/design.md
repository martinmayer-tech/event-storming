# Design - 0000046-sign-out-failure

## Feature
- Problem: a failed sign-out leaves the person on the page with no message. A second press during a slow sign-out starts a second run.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000045)
- Feature ID: 0000046-sign-out-failure
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.4 (patch, a fix). The product goes to 0.24.4 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a signed-in person, I learn when sign-out fails and can try again, so I never think I left when I did not.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0013, ADR-0017, ADR-0025
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: a failed sign-out tells the person, so they do not leave a shared device signed in
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: the **Sign out** button shows "Signing out" and stays disabled while sign-out runs.
  - canvas-web: if sign-out rejects, the menu shows the alert "Sign-out did not finish. Try again." and enables the button.
- Dependency order: the menu change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the pending state, the failure alert, retry, tests, and docs
- Out: changes to the sign-out steps or their order
- Deferred: none

## Assumptions
- Each sign-out step tolerates a repeat. Impact if wrong: a retry fails again and the alert shows again.

## Risks
- The alert text overflows the narrow menu bar: likelihood low, impact low. Mitigation: the menu wraps its content.

## Dependencies
- Upstream: row 0000005 (human sign-in and canvas access)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sign-out-failure | ravintio-implement | Menu change and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 06:14 AM UTC
