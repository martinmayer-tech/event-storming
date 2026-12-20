# Design - 0000148-server-deployment

## Feature
- Problem: nobody outside this Mac can use the app.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000148-server-deployment
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.18. The product 0.24.100.

## Product Layer
- User stories:
  - US-001: As a person who runs sessions, I want the app on a server, so that remote people can join.
- Acceptance criteria confirmed: 3. One server runs the whole app for remote people.
- Constraints: no real server, account, or domain takes part in the tests.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: a public sign-in service, with a private admin side and limits on password guesses
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - e2e: the tests and the rehearsal of the server files.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/server/
- deploy/rehearsal/
- src/e2e/
- README.md

## Scope
- In: the server files, the scripts, the guide, and the rehearsal
- Out: The rent of a server, DNS, and a deployment to it
- Deferred: none

## Assumptions
- Docker Compose 2.24 or later runs on the server. Impact if wrong: Compose refuses the files with a clear message.

## Risks
- A lost server takes its backups with it: likelihood medium, impact high. Mitigation: The guide tells the person to copy them to another machine
- A failed certificate stops the start: likelihood medium, impact low. Mitigation: The guide names the usual causes and the log to read

## Dependencies
- Upstream: ADR-0046, ADR-0136, ADR-0152, ADR-0164
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - server-deployment | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 10:24 a.m. UTC
