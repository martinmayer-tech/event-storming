# Design - 0000033-turn-production

## Feature
- Problem: the Compose coturn runs on loopback with no TLS and a default secret, so a shared deployment can't run voice safely.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000032)
- Feature ID: 0000033-turn-production
- Discovery: see `plan/current/discovery.md`
- Version: 0.24.0 (minor bump from 0.23.0, a new deployment option)

## Product Layer
- User stories:
  - US-001: As an operator, I start Compose with a production override, so that coturn uses my secret, certificate, and public address
  - US-002: As an operator, I get a refusal when a setting is missing, so that no default secret or open relay reaches production
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands each story.
- Constraints: ADR-0036
- Integrations: coturn, the sync server ICE route, and Docker Compose

## Architecture Layer
- Latency target: not constrained. The relay path stays as in ADR-0036.
- Availability target: coturn restarts unless stopped, as today.
- Scalability target: the relay port range stays 49160 to 49200.
- Security:
  - Compose reads `TURN_SECRET`, `TURN_EXTERNAL_IP`, `TURN_REALM`, `TURN_TLS_DIR`, and `TURN_URLS` with `${VAR:?}`, so none has a default.
  - coturn mounts the certificate folder read-only and serves TLS on 5349.
  - coturn refuses relays to private, loopback, link-local, and shared ranges, for IPv4 and IPv6.
  - The override keeps `use-auth-secret`, `no-cli`, and `no-multicast-peers`.
  - Data classification: internal. The secret never enters the repository.
- Data privacy: no data stored.
- Observability: coturn logs to stdout, as today.
- Cost boundary: not constrained

## Engineering Layer
- Stack: Docker Compose, coturn 4.6 / Vitest / GitHub Actions
- Build target: docker
- Components:
  - Compose: `deploy/coturn/compose.production.yml` replaces the coturn command and ports, and makes the two sync-server TURN settings required.
  - e2e: `deploy/turn-production.test.ts` checks the override as text. `vitest.config.ts` includes `deploy/**/*.test.ts`.
- Dependency order: the override, then the test, then docs.
- Data ownership: no data.
- Deployment: `docker compose -f docker-compose.yml -f deploy/coturn/compose.production.yml up -d`.
- API versioning: not applicable

## Component Paths
- deploy/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In: the override file, its required settings, TLS on 5349, the peer blocklist, and the README section
- Out: certificate issue and renewal, hosting, DNS, and firewall setup
- Deferred: none

## Assumptions
- The host has a public IPv4 address and a certificate for the TURN host name. Impact if wrong: the operator needs a separate setup.

## Risks
- The base and override port lists clash: likelihood medium, impact medium. Mitigation: `!override` replaces the base ports.
- A gap in the peer blocklist opens an internal host: likelihood low, impact high. Mitigation: the list covers every RFC 1918, loopback, link-local, and shared range, and a test checks it.

## Dependencies
- Upstream: row 0000025 (proximity voice, ADR-0036)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - production-override | ravintio-implement | Compose override and its test |
| REQ-002 - required-settings | ravintio-implement | Required settings and their test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 02:06 AM UTC
