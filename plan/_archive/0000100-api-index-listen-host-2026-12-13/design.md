# Design - 0000100-api-index-listen-host

## Feature
- Problem: the API index names a listen address the server does not bind.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000099)
- Feature ID: 0000100-api-index-listen-host
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.3, and the product 0.24.55.

## Product Layer
- User stories:
  - US-001: As an operator, I read the address the sync server binds in the API index.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0057, ADR-0075
- Integrations: the living docs

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. Compose still publishes the port on loopback only.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (e2e repo guard)
- Components:
  - e2e: a repo guard checks that the API index states the host and port `src/main.ts` binds.
  - docs: the API index states `0.0.0.0:1234`.
- Dependency order: the guard, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- docs/

## Scope
- In: the API index sentence and a guard test
- Out: the bind address itself, which stays as it is
- Deferred: none

## Assumptions
- The default port stays 1234. Impact if wrong: the guard fails and names the new port.

## Risks
- A reader takes `0.0.0.0` as public exposure: likelihood low, impact low. Mitigation: the overview states that Compose binds loopback.

## Dependencies
- Upstream: ADR-0057, ADR-0075
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - api-index-listen-host | ravintio-implement | doc fix with a guard |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:45 AM UTC
