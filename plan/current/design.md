# Design - 0000104-web-subject-utf8-decode

## Feature
- Problem: canvas-web decodes the token's `sub` claim as Latin-1, so a non-ASCII subject differs from the server's and a long one gets no local copy.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000103)
- Feature ID: 0000104-web-subject-utf8-decode
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.31, and the product 0.24.59.

## Product Layer
- User stories:
  - US-001: As a signed-in person with a non-ASCII account id, I keep a local canvas copy under my real subject.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0079
- Integrations: the local canvas copy

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The client reads the claim only to name a local database.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vite / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: `subjectFromToken` decodes the payload bytes as UTF-8 with `TextDecoder`.
- Dependency order: canvas-web, then docs.
- Data ownership: no stored data changes. A copy saved under a Latin-1 name stays until sign-out clears it.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/

## Scope
- In: the subject decode, a test, and the docs that name it
- Out: moving copies saved under a Latin-1 name, which sign-out deletes
- Deferred: none

## Assumptions
- No released user has a non-ASCII subject. Keycloak issues UUID subjects by default. Impact if wrong: that user's next load starts without the old copy.

## Risks
- Bad UTF-8 in a payload: likelihood low, impact low. Mitigation: the decoder replaces bad bytes, and the length check still holds.

## Dependencies
- Upstream: ADR-0079
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - web-subject-utf8-decode | ravintio-implement | client decode fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:43 AM UTC
