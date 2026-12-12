# Design - 0000044-history-load-older-reset

## Feature
- Problem: if a person closes History while an older page loads, **Load older** stays disabled on every later open. Older history is out of reach until a reload.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000043)
- Feature ID: 0000044-history-load-older-reset
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.2 (patch, a fix). The product goes to 0.24.2 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a member, I load older history after any close and reopen of the panel.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0023, ADR-0025
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: each open of the History panel resets `loadingOlder` with the rest of its state.
- Dependency order: the panel change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the reset of the older page load state on open, a test, and docs
- Out: other History panel behaviour
- Deferred: none

## Assumptions
- A late answer for a closed panel must still change nothing. Impact if wrong: rows from an old open show in a new one.

## Risks
- The reset lets two older page loads run at once: likelihood low, impact low. Mitigation: the generation check drops the answer from the closed open.

## Dependencies
- Upstream: row 0000009 (presence and history)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - history-load-older-reset | ravintio-implement | Panel change and a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 05:42 AM UTC
