# Design - 0000091-sticky-lone-surrogate

## Feature
- Problem: a sticky route answers with a lone surrogate that the canvas stores as U+FFFD.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000090)
- Feature ID: 0000091-sticky-lone-surrogate
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.5, and the product 0.24.46.

## Product Layer
- User stories:
  - US-001: As an agent, I get the sticky the canvas stores, or a refusal.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0029, ADR-0097, ADR-0100
- Integrations: the sticky routes, import, and the MCP sticky tools through REST

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (board-model)
- Components:
  - board-model: the text and note checks and the canvas file parser refuse a lone surrogate.
- Dependency order: board-model, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none. A refusal uses the existing 400 codes.

## Component Paths
- src/board-model/
- src/sync-server/
- docs/

## Scope
- In: the text and note checks, the canvas file parser, tests, and the docs that state the rule
- Out: chat text, which ADR-0035 treats on its own
- Deferred: none

## Assumptions
- No client sends a lone surrogate on purpose. Impact if wrong: that client gets 400 where it got a changed sticky before.

## Risks
- The Yjs update check refuses a lone surrogate too: likelihood low, impact low. Mitigation: Yjs cannot carry one, so the check never meets one.

## Dependencies
- Upstream: ADR-0029, ADR-0097, ADR-0100
- Downstream: sync-server sticky routes and import, agent-mcp sticky tools, canvas-web import
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sticky-lone-surrogate | ravintio-implement | input check fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 11:24 PM UTC
