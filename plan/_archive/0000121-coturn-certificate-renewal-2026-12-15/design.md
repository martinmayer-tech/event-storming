# Design - 0000121-coturn-certificate-renewal

## Feature
- Problem: coturn keeps a renewed TLS certificate unused until the operator restarts it, and a restart drops live calls.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000118)
- Feature ID: 0000121-coturn-certificate-renewal
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.7. The product follows the version policy.

## Product Layer
- User stories:
  - US-001: As an operator, I renew the coturn certificate files, and coturn serves them with no restart.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0046, ADR-0057
- Integrations: the production coturn override

## Architecture Layer
- Latency target: unchanged
- Availability target: a renewal drops no live call
- Scalability target: unchanged
- Security: the sidecar mounts the TLS folder read-only, runs as `nobody`, and opens no port
- Data privacy: unchanged
- Observability: the sidecar logs one line per reload
- Cost boundary: not constrained

## Engineering Layer
- Stack: Docker Compose / coturn / Vitest / GitHub Actions
- Build target: docker
- Components:
  - e2e: a test reads the override and checks the reload service.
  - deploy: `coturn-cert-reload` runs the coturn image in the coturn PID namespace. Every 60 s it hashes both files. On a change it sends `SIGUSR2` to coturn.
  - docs: the README renewal step and the living docs state the reload.
- Dependency order: the test, then the override, then docs.
- Data ownership: no stored data changes.
- Deployment: the production override gains one service. The base Compose file stays as it is.
- API versioning: none

## Component Paths
- src/e2e/
- deploy/coturn/
- docs/
- README.md

## Scope
- In: the reload service, its test, and the docs
- Out: issuing certificates, such as an ACME client. The operator keeps the issuer of their choice.
- Deferred: none

## Assumptions
- The operator's issuer replaces `cert.pem` and `key.pem` in `TURN_TLS_DIR`. Impact if wrong: the hash never changes, and the README restart step still applies.

## Risks
- A reload reads a half-written file pair: likelihood low, impact medium. Mitigation: a failed reload keeps the old context, and the next change sends a fresh signal.

## Dependencies
- Upstream: ADR-0046, ADR-0057
- Downstream: none
- Approved dependencies: none new. The service reuses `coturn/coturn:4.6`.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - coturn-certificate-renewal | ravintio-implement | Compose service with a file test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 15 Dec 2026 @ 10:54 PM UTC
