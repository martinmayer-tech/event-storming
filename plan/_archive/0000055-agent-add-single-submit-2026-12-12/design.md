# Design - 0000055-agent-add-single-submit

## Feature
- Problem: a double click on **Add agent** issues two agent tokens and shows one secret. The unseen token stays valid until someone revokes it.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000054)
- Feature ID: 0000055-agent-add-single-submit
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.10, and the product 0.24.10.

## Product Layer
- User stories:
  - US-001: As a canvas owner, I add an agent once per submit, so no token exists whose secret I never saw.
  - US-002: As a canvas owner, I send one invite request per submit, so the panel does not race itself.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0015, ADR-0019, ADR-0061
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: improved. No agent token exists without a shown secret.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `AgentsSection.change` and `SharePanel.change` keep a busy flag in a ref. A call while busy returns at once. The form or section sets `aria-busy` while a request runs.
- Dependency order: the agents change, the sharing change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `SharePanel.tsx`, its tests, and docs
- Out: server-side deduplication of agent tokens
- Deferred: none

## Assumptions
- None.

## Risks
- A request that never settles leaves the panel busy: likelihood low, impact low. Mitigation: the fetch fails on a network error, and closing the panel unmounts the section.

## Dependencies
- Upstream: row 0000045 (Share panel fresh list), with sharing from ADR-0015 and agent tokens from ADR-0019
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - agent-single-submit | ravintio-implement | Panel change |
| REQ-002 - share-single-submit | ravintio-implement | Panel change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 09:02 AM UTC
