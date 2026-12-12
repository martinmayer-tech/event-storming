# Design - 0000052-stopped-canvas-edits

## Feature
- Problem: after a failed sign-out, the stopped page still offers edits. The doc no longer exists, so those edits never sync and never save.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000051)
- Feature ID: 0000052-stopped-canvas-edits
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.7, and the product 0.24.7.

## Product Layer
- User stories:
  - US-001: As a member whose sign-out failed, I see no edit controls on a stopped canvas, so I never make edits that vanish.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0014, ADR-0062, ADR-0066
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged. The server enforces roles anyway.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `readOnly` in `CanvasPage` also holds when the status reads `stopped`. The page then shows the read-only layout without the "View only" badge.
- Dependency order: the page change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `readOnly` in `CanvasPage.tsx`, its tests, and docs
- Out: chat and voice, which use their own server routes. Sign-out itself.
- Deferred: none

## Assumptions
- No path turns a stopped session back on. Impact if wrong: the controls stay off until a reload.

## Risks
- A viewer badge shows on a stopped page and misleads: likelihood low, impact low. Mitigation: the badge keeps its own access check.

## Dependencies
- Upstream: rows 0000046 (sign-out failure) and 0000050 (stopped status)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - stopped-canvas-edits | ravintio-implement | Page change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 08:02 AM UTC
