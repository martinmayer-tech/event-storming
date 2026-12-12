# Design - 0000092-progress-stickies-shape

## Feature
- Problem: a progress write stores a start sticky list that holds a non-object, which the spec forbids.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000091)
- Feature ID: 0000092-progress-stickies-shape
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.18, and the product 0.24.47.

## Product Layer
- User stories:
  - US-001: As a client, I get a refusal for a progress record the spec forbids.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0044, ADR-0045
- Integrations: the tutorial progress routes

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the progress record check refuses a start sticky that is not an object.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none. A refusal uses the existing 400 `invalid-body`.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the progress record check, tests, and the docs that state the rule
- Out: the length unit of `stepId` and event names, which row 0000093 treats
- Deferred: none

## Assumptions
- canvas-web writes only objects in the list. Impact if wrong: the tutorial loses saved progress on that canvas.

## Risks
- A stored record with a non-object entry stays stored: likelihood low, impact low. Mitigation: canvas-web drops it on load.

## Dependencies
- Upstream: ADR-0044, ADR-0045
- Downstream: canvas-web tutorial progress
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - progress-stickies-shape | ravintio-implement | input check fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 11:40 PM UTC
