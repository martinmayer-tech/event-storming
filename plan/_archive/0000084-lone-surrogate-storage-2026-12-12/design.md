# Design - 0000084-lone-surrogate-storage

## Feature
- Problem: tutorial progress and agent token names accept a lone surrogate. PostgreSQL refuses it in progress with a 500, and alters it in a token name.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000083)
- Feature ID: 0000084-lone-surrogate-storage
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.14, and the product 0.24.39.

## Product Layer
- User stories:
  - US-001: As a client, I get 400 `invalid-body` for a progress record with a lone surrogate, never 500.
  - US-002: As an owner, I get 400 `invalid-body` for a token name with a lone surrogate, so the stored name matches the answer.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0081, ADR-0086
- Integrations: the tutorial progress and agent token routes

## Architecture Layer
- Latency target: unchanged
- Availability target: no 500 from a lone surrogate
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `unstorable` and the token name check refuse a lone surrogate.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns progress and token rows. No schema change.
- Deployment: unchanged
- API versioning: none. Only bodies PostgreSQL refused or altered now get 400.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the progress and token name checks, their tests, and the docs that state them
- Out: sticky text, which board-model checks and history stores as an excerpt
- Deferred: none

## Assumptions
- No client sends a lone surrogate on purpose. Impact if wrong: that client gets 400 in place of 500 or an altered name.

## Risks
- The memory store now refuses input it kept before: likelihood low, impact low. Mitigation: both stores now match.

## Dependencies
- Upstream: ADR-0081, ADR-0086
- Downstream: canvas-web tutorial and share panel, agent-mcp
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - lone-surrogate-storage | ravintio-implement | input check change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 9:24 PM UTC
