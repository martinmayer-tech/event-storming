# Design - 0000143-database-test-stability

## Feature
- Problem: two sync-server tests rely on the order of stickies made in one millisecond. Database hooks also fail on a machine that pauses for seconds.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000142)
- Feature ID: 0000143-database-test-stability
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.35. The product 0.24.95.

## Product Layer
- User stories:
  - US-001: As the agent, I run the sync-server suite on a busy machine, so that a failure means a real fault.
- Acceptance criteria confirmed: 2. The tie tests pass with every sticky in one millisecond. Hooks and tests allow 30 s, and the reset is one statement.
- Constraints: product sort order stays as it is (createdAt, then id).
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The reset runs only against the test database.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: the two tests compare stickies by text, not list position. `resetDatabase` drops every table in one statement. Hooks and tests get a 30 s limit.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the two tie tests, the database reset, the Vitest limits, and the docs
- Out: the VM swap setting on the human's machine
- Deferred: none

## Assumptions
- A pause stays under about 10 s. Impact if wrong: a 30 s limit can still expire.

## Risks
- A real hang takes 30 s to fail: likelihood low, impact low. Mitigation: CI still fails it.

## Dependencies
- Upstream: ADR-0004
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - database-test-stability | ravintio-implement | one module with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 04:06 AM UTC
