# Design - 0000076-catch-up-token

## Feature
- Problem: after an outage longer than the token life, the Chat and History catch-up sends an expired token. The server refuses it, and the panels drop the refusal, so a message or entry from the outage never shows.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000075)
- Feature ID: 0000076-catch-up-token
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.25, and the product 0.24.31.

## Product Layer
- User stories:
  - US-001: As a collaborator back from an outage, Chat and History show what happened while the link was down.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0062, ADR-0073
- Integrations: the chat, history, share, voice, and tutorial progress routes

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. Tokens still come only from the identity client.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / GitHub Actions
- Build target: web (canvas-web)
- Components:
  - canvas-web: each REST client awaits its token getter. `main.tsx` passes `auth.getAccessToken`, which renews a token near expiry.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data here.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the token getter of all five REST clients, their tests, and docs
- Out: a retry after a 401, and the panels' silent catch-up errors
- Deferred: none

## Assumptions
- A renewal before a REST call costs no more than the provider's renewal. Impact if wrong: one shared renewal per expiry.

## Risks
- A failed renewal now throws before the request: likelihood low, impact low. Mitigation: each caller already handles a thrown error.

## Dependencies
- Upstream: ADR-0062, ADR-0073
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - fresh-rest-token | ravintio-implement | Client change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 7:03 PM UTC
