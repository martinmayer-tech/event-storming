# Design - 0000057-silent-renewal-retry

## Feature
- Problem: one failed token renewal while online replaces the canvas with the sign-in expired message, even when the identity provider only blinked.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000056)
- Feature ID: 0000057-silent-renewal-retry
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.12, and the product 0.24.12.

## Product Layer
- User stories:
  - US-001: As a signed-in member, I keep my canvas through a short identity provider outage, so I never reload for a blip.
  - US-002: As a member whose sign-in ended, I still see the reload prompt, so I know to sign in again.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0013, ADR-0016
- Integrations: the identity provider through `oidc-client-ts`

## Architecture Layer
- Latency target: the first retry runs 1 s after the failure
- Availability target: the canvas survives a provider outage of any length while the provider's session lasts
- Scalability target: at most one renewal per 30 s per tab once the backoff reaches its cap
- Security: unchanged. A refused renewal still stops the session.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `RenewalError` gains `ended`. `auth.ts` sets it when the provider refused the renewal with an OAuth error code that ends the session.
  - canvas-web: `session.ts` keeps the canvas for any renewal failure that has not ended. While online it retries with a backoff from 1 s to 30 s.
- Dependency order: the error kind, the retry, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `auth.ts`, `session.ts`, their tests, and docs
- Out: the MCP change feed, which row 0000058 covers
- Deferred: none

## Assumptions
- The provider answers a dead session with an OAuth error code. Impact if wrong: the page retries instead of asking for a reload, and shows "Offline".

## Risks
- A provider answers a dead session with a network error forever: likelihood low, impact medium. Mitigation: the status reads "Offline", and the backoff caps at one try per 30 s.

## Dependencies
- Upstream: ADR-0016 (reconnect and token renewal)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - renewal-retry | ravintio-implement | Session change |
| REQ-002 - ended-session-stop | ravintio-implement | Auth change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 09:36 AM UTC
