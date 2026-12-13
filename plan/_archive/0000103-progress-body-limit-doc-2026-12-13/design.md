# Design - 0000103-progress-body-limit-doc

## Feature
- Problem: the agent guide and the OpenAPI intro omit the 256 KiB tutorial progress body cap, so they give 4,096 bytes for that route.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000102)
- Feature ID: 0000103-progress-body-limit-doc
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.6, and the product 0.24.58.

## Product Layer
- User stories:
  - US-001: As a client author, I read every request body cap in the agent guide and the OpenAPI intro.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0045, ADR-0117
- Integrations: the agent guide and the OpenAPI spec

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
- Build target: node (e2e repo guard)
- Components:
  - e2e: the agent doc guard checks both docs against the progress cap constant.
  - docs: the agent guide limits table, its `body-too-large` row, and the OpenAPI intro state the cap.
- Dependency order: the guard, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- src/sync-server/docs/
- docs/

## Scope
- In: the three doc places and a guard test
- Out: the cap itself, which stays as it is
- Deferred: none

## Assumptions
- No other route has a body cap the docs omit. Impact if wrong: another doc gap remains.

## Risks
- The guard reads constants with a pattern: likelihood low, impact low. Mitigation: it fails when the pattern finds nothing.

## Dependencies
- Upstream: ADR-0045, ADR-0117
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - progress-body-limit-doc | ravintio-implement | doc fix with a guard |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:29 AM UTC
