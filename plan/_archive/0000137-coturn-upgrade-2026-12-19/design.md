# Design - 0000137-coturn-upgrade

## Feature
- Problem: the pinned coturn release has published faults that bypass the peer blocklist, and one person can take every relay port.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000137-coturn-upgrade
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.13. The product 0.24.89.

## Product Layer
- User stories:
  - US-001: As an operator, I want a supported voice relay with limits, so that nobody can use it to reach my network or block others.
- Acceptance criteria confirmed: 3. coturn 4.19.2 runs with a full peer blocklist and relay quotas.
- Constraints: local voice, TLS on 5349, and certificate reload keep working.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: closes the known bypasses of the peer blocklist and bounds relay use
- Data privacy: unchanged
- Observability: coturn logs each refused peer, as before
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: Docker Compose
- Components:
  - Both Compose files: the coturn image and its arguments.
  - e2e and sync-server: the tests that read those files.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/
- docker-compose.yml
- src/e2e/
- src/sync-server/test/
- docs/

## Scope
- In: the image, the blocked ranges, the quotas, their tests, and the docs
- Out: A bandwidth limit, a wider relay port range, and a blocklist entry for the public address of the host
- Deferred: none

## Assumptions
- A browser opens one relay per TURN URL for each voice link. Impact if wrong: A device with several network routes meets the quota sooner and loses some spare routes.

## Risks
- A blocked range refuses a real peer: likelihood low, impact high. Mitigation: A probe relays to a public address and gets 403 for private and special ones
- The quota cuts off a person in a busy spot: likelihood low, impact medium. Mitigation: Twelve relays cover six links on two TURN URLs
- The certificate reload stops working: likelihood low, impact medium. Mitigation: A probe sends `SIGUSR2` and reads the reload line in the log

## Dependencies
- Upstream: ADR-0046, ADR-0057, ADR-0136
- Downstream: none
- Approved dependencies: `coturn/coturn:4.19.2` in place of `coturn/coturn:4.6`

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - coturn-upgrade | ravintio-implement | one deployment file with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 10:18 p.m. UTC
