# Design - 0000108-email-subject-code-points

## Feature
- Problem: the server and the browser count email and subject limits in UTF-16 units, but the spec and the database count code points.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000107)
- Feature ID: 0000108-email-subject-code-points
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.24, canvas-web 0.24.32, and the product 0.24.63.

## Product Layer
- User stories:
  - US-001: As an owner, I invite and remove people whose email or account id holds characters above U+FFFF, up to the stated limits.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0099, ADR-0109, ADR-0120
- Integrations: the sharing routes, the token check, and the local canvas copy

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The limits stay at 254 and 255.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node / React / Vitest / GitHub Actions
- Build target: docker (sync-server) and browser (canvas-web)
- Components:
  - sync-server: the invite, member, member-row, and token checks count code points.
  - canvas-web: `subjectFromToken` counts code points, as the server does.
- Dependency order: sync-server, then canvas-web, then docs.
- Data ownership: no schema change. The database checks already count code points.
- Deployment: unchanged
- API versioning: none. Requests that got 400 now pass.

## Component Paths
- src/sync-server/
- src/canvas-web/
- docs/

## Scope
- In: the four server checks, the browser subject check, tests, and the docs that state the unit
- Out: other length checks, which earlier runs settled
- Deferred: none

## Assumptions
- No stored email or subject exceeds the code point limit. The database checks make that so. Impact if wrong: none.

## Risks
- A subject of 255 code points takes up to 1,020 bytes in a path or token: likelihood low, impact low. Mitigation: the token cap of 8,192 characters still holds.

## Dependencies
- Upstream: ADR-0099, ADR-0109
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - email-subject-code-points | ravintio-implement | length unit fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 03:40 AM UTC
