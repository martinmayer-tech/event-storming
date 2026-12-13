# Design - 0000098-long-username-kept

## Feature
- Problem: a username over 255 UTF-16 units loses the person's name, and presence shows "Person" and a subject prefix.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000097)
- Feature ID: 0000098-long-username-kept
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.21, and the product 0.24.53.

## Product Layer
- User stories:
  - US-001: As a person with a long username, others see my name in presence, cut to 64 code points.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0113
- Integrations: presence, history actors, and chat authors

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The token cap bounds the claim.
- Data privacy: unchanged. A claim that holds `@` still falls back.
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the verifier keeps any non-empty `preferred_username`. The token cap bounds it.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/
- README.md

## Scope
- In: the verifier username rule, a test, and the docs that name the unit
- Out: the subject and email bounds, which keep 255 and their own rules
- Deferred: none

## Assumptions
- No caller relies on a username of at most 255 units. Impact if wrong: a caller gets a longer string.

## Risks
- A long claim takes more memory per connection: likelihood low, impact low. Mitigation: the 8,192-character token cap bounds it.

## Dependencies
- Upstream: ADR-0113
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - long-username-kept | ravintio-implement | server claim fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:15 AM UTC
