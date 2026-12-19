# Design - 0000136-production-compose-split

## Feature
- Problem: the documented production command also starts a test sign-in service with known passwords, and the server trusts it.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000136-production-compose-split
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.12. The product 0.24.88.

## Product Layer
- User stories:
  - US-001: As an operator, I want the production command to refuse development defaults, so that nobody can sign in with a published password.
- Acceptance criteria confirmed: 3. The production command starts no Keycloak and stops when a setting is missing.
- Constraints: local runs and CI keep their command. The README production command stays the same.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: removes published passwords from the production path
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: Docker Compose
- Components:
  - Production override: removes `keycloak`, requires the issuer, the origins, the database password, and the public sync URL.
  - e2e: a test that reads the merged Compose result.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/
- src/e2e/
- docs/

## Scope
- In: the production override, its test, the README, and the docs
- Out: A bundled production identity provider, TLS for the web ports, and database backups
- Deferred: none

## Assumptions
- Operators run a Compose release that knows `!reset`, 2.24 or later. Impact if wrong: An older Compose stops with a parse error and starts nothing.

## Risks
- An operator with a running set-up meets new required settings: likelihood medium, impact low. Mitigation: Compose names each missing setting, and the README lists them
- A new database password does not match an existing volume: likelihood medium, impact medium. Mitigation: The README says how to change the password in an existing database

## Dependencies
- Upstream: ADR-0013, ADR-0046
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - production-compose-split | ravintio-implement | one deployment file with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 09:50 p.m. UTC
