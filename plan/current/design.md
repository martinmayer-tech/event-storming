# Design - 0000042-coturn-start-argument

## Feature
- Problem: coturn logs an error with an empty argument name at every start. An operator can't tell it from a real fault.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000041)
- Feature ID: 0000042-coturn-start-argument
- Discovery: see `plan/current/discovery.md`
- Version: e2e 0.24.1 (patch, a fix to the Compose files that e2e checks). The product goes to 0.24.1 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an operator, I read a coturn start log free of false errors. A real fault then stands out.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0036, ADR-0046
- Integrations: coturn 4.6

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged. coturn keeps every setting from the command line.
- Data privacy: unchanged
- Observability: the coturn start log holds no error and no missing-file warning for its configuration
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Vitest / GitHub Actions / Docker Compose
- Build target: docker (coturn runs from Docker Compose)
- Components:
  - Compose files: both coturn commands replace `-n` with `-c` and `/dev/null`.
  - e2e: the Compose tests check that neither command holds `-n`, and that each names `/dev/null` as its configuration.
- Dependency order: tests, then the Compose files, then docs.
- Data ownership: none. No stored data changes.
- Deployment: an operator restarts coturn to pick up the change.
- API versioning: none

## Component Paths
- docker-compose.yml
- deploy/
- src/e2e/
- docs/
- product.yml

## Scope
- In: the coturn start argument in both Compose files, the tests, and docs
- Out: other coturn warnings, such as the pid file path and the missing default certificate
- Deferred: none

## Assumptions
- An empty configuration file has the same effect as `-n`. Impact if wrong: coturn reads a setting the command line does not set.

## Risks
- A later coturn image treats `/dev/null` differently: likelihood low, impact medium. Mitigation: the image tag stays at 4.6, and P3 starts the Compose coturn and reads its log.

## Dependencies
- Upstream: row 0000025 (proximity voice), row 0000033 (TURN production)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - coturn-start-argument | ravintio-implement | Compose change and file tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 05:07 AM UTC
