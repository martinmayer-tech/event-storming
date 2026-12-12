# Design - 0000083-email-lowercase-length

## Feature
- Problem: the server checks an email's length before it lower-cases it. Lower-casing can lengthen it past 254, and PostgreSQL then refuses the row.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000082)
- Feature ID: 0000083-email-lowercase-length
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.13, and the product 0.24.38.

## Product Layer
- User stories:
  - US-001: As a canvas owner, I get 400 `invalid-email` for an invite email that is too long once lower-cased.
  - US-002: As a member with such a verified email, I still open canvases, with no stored email.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0014, ADR-0085
- Integrations: the invite route and the Yjs sign-in

## Architecture Layer
- Latency target: unchanged
- Availability target: no 500 from an email length
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the invite route and `verifiedEmail` lower-case first, then check the length.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns access rows. No schema change.
- Deployment: unchanged
- API versioning: none. Only emails PostgreSQL refused before now get 400.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the two email length checks, their tests, and the docs that state the rule
- Out: a schema change to the email column
- Deferred: none

## Assumptions
- No real address grows past 254 characters when lower-cased. Impact if wrong: that person gets no stored email, as an over-long email does today.

## Risks
- The memory store now drops an email it kept before: likelihood low, impact low. Mitigation: both stores now match.

## Dependencies
- Upstream: ADR-0014, ADR-0085
- Downstream: canvas-web share panel
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - email-lowercase-length | ravintio-implement | input check change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 9:07 PM UTC
