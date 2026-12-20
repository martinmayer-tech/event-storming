# Design - 0000147-production-rehearsal

## Feature
- Problem: nobody has run the production settings as a whole.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000147-production-rehearsal
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.17. The product 0.24.99.

## Product Layer
- User stories:
  - US-001: As a person who deploys the app, I want a full rehearsal of the production stack, so that I find faults before my users do.
- Acceptance criteria confirmed: 3. One command proves the production stack on one machine.
- Constraints: the rehearsal leaves a local stack alone and removes its own containers.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: one more allowed relay peer, which is coturn itself
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - e2e: the rehearsal and its CI job.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/
- src/e2e/
- .github/workflows/ci.yml
- README.md

## Scope
- In: the rehearsal, the coturn relay address, CI, and the README
- Out: A public server, public DNS, and a public certificate
- Deferred: none

## Assumptions
- The coturn image keeps expanding `$(...)` in its arguments. Impact if wrong: coturn fails to start, and the rehearsal in CI fails.

## Risks
- The rehearsal needs more memory than a small Docker VM has: likelihood medium, impact low. Mitigation: CI runs it too, and the README names the memory it needs
- The allowed address opens a path into the Docker network: likelihood low, impact high. Mitigation: Only the address of coturn opens, and a test checks the list

## Dependencies
- Upstream: ADR-0046, ADR-0136, ADR-0152, ADR-0153
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - production-rehearsal | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 05:57 a.m. UTC
