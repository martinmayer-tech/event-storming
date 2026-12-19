# Design - 0000135-signed-in-user-limits

## Feature
- Problem: one signed-in person can slow the server for everyone with large canvases, many canvases, or many REST calls.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000135-signed-in-user-limits
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.10, sync-server 0.18.32, canvas-web 0.24.35. The product 0.24.87.

## Product Layer
- User stories:
  - US-001: As a facilitator, I want the server to hold each person to fair limits, so that nobody can slow my workshop.
- Acceptance criteria confirmed: 3. Each limit stops abuse and stays far above the workshop targets.
- Constraints: the limits stay clear of 2,000 stickies and 20 people. An export of 10,001 stickies still imports (ADR-0112).
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: bounds memory, storage, and processor use per person
- Data privacy: unchanged
- Observability: the existing `rejected` and `update-refused` lines name each refusal
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - board-model: `MAX_CANVAS_STICKIES`, and `addSticky` and `importCanvas` refuse a full canvas.
  - sync-server: the update check, the claim, and both REST handlers apply the limits.
  - canvas-web: the page names a full canvas and a person at the canvas cap.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- docs/

## Scope
- In: the three limits, their messages, their tests, and the docs
- Out: A rate limit on Yjs document updates, and the small records that deleted stickies leave
- Deferred: none

## Assumptions
- No real person owns 500 canvases. Impact if wrong: That person cannot claim another canvas until an operator raises the cap.

## Risks
- A real canvas or agent meets a limit: likelihood low, impact medium. Mitigation: The sticky cap is ten times the target, and the page and the API name the limit
- A full canvas refuses an offline edit, and the page stops: likelihood low, impact medium. Mitigation: The page checks the cap before each add, import, and undo
- Two claims at once pass the owner cap: likelihood low, impact low. Mitigation: A lock per owner orders the claims, and a test runs them together

## Dependencies
- Upstream: ADR-0020, ADR-0049, ADR-0112
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - signed-in-user-limits | ravintio-implement | three components with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 09:12 p.m. UTC
