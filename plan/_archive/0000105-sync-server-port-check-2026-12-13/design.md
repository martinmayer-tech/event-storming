# Design - 0000105-sync-server-port-check

## Feature
- Problem: a bad `PORT` reports a storage failure, and a busy port crashes with a stack instead of one JSON line.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000104)
- Feature ID: 0000105-sync-server-port-check
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.23, and the product 0.24.60.

## Product Layer
- User stories:
  - US-001: As an operator, I read one JSON line that names a bad or busy port when the server cannot start.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0115
- Integrations: the start-up log

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. No line holds the connection string.
- Data privacy: unchanged
- Observability: two start-up events, `port-config-invalid` and `listen-failed`
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node / Hocuspocus / Vitest / GitHub Actions
- Build target: docker (sync-server)
- Components:
  - sync-server: `main.ts` checks `PORT` as an integer from 0 to 65535. `createSyncServer` rejects on a listen error. `main.ts` writes `listen-failed` with the error code for it.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the port check, the listen error, tests, and the docs that list start-up lines
- Out: other optional settings
- Deferred: none

## Assumptions
- No deployment sets `PORT` to a value with spaces or a sign. Impact if wrong: that start fails with a clear line.

## Risks
- A listen error after start-up: likelihood low, impact low. Mitigation: the handler goes once the server listens.

## Dependencies
- Upstream: ADR-0115
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sync-server-port-check | ravintio-implement | start-up check fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:57 AM UTC
