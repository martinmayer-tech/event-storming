# Design - 0000080-chat-restart-catch-up

## Feature
- Problem: after a server restart, the Chat catch-up misses messages once the new run passes the shown `seq`. The old rows stay.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000079)
- Feature ID: 0000080-chat-restart-catch-up
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.28, and the product 0.24.35.

## Product Layer
- User stories:
  - US-001: As a facilitator back after a server restart, I see the new run's messages and not the cleared ones.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0070, ADR-0076
- Integrations: the chat route

## Architecture Layer
- Latency target: one chat request per catch-up, as before
- Availability target: unchanged
- Scalability target: a catch-up reads at most 200 messages, the server's cap
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: the Chat catch-up lists near the view centre with no `after` cursor. The ADR-0076 check then meets the new run's low `seq` values.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the Chat catch-up request, its tests, and docs
- Out: a server run id on chat messages, and REST and MCP `after` readers
- Deferred: none

## Assumptions
- A new run that kept any near message below the shown `seq` reveals the reset. Impact if wrong: old rows stay, but no new message goes missing.

## Risks
- A catch-up reads up to 200 messages instead of the gap: likelihood medium, impact low. Mitigation: the server caps chat at 200.

## Dependencies
- Upstream: ADR-0070, ADR-0076
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - restart-catch-up | ravintio-implement | Panel change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 8:10 PM UTC
