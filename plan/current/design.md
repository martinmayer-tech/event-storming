# Design - 0000113-yjs-sticky-list-content

## Feature
- Problem: a forged Yjs update hides unbounded list content inside a sticky map, and the update check passes it.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000112)
- Feature ID: 0000113-yjs-sticky-list-content
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.9, and the product 0.24.68.

## Product Layer
- User stories:
  - US-001: As a canvas owner, I trust that no writer hides data inside a sticky past the sticky limits.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0020, ADR-0127
- Integrations: the sync server update check

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: closes a second bypass of security finding S-005
- Data privacy: unchanged
- Observability: unchanged. A refusal logs `update-refused` with its rule.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / Yjs / GitHub Actions
- Build target: node (board-model)
- Components:
  - board-model: `checkStickyValue` refuses a sticky map whose list part holds a live item.
  - sync-server: unchanged code. Its update check gains the rule through board-model.
  - docs: the board-model contract states the rule.
- Dependency order: the test, then the check, then docs.
- Data ownership: board-model owns the canvas schema. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/board-model/
- src/sync-server/
- docs/

## Scope
- In: the schema check, its tests, a sync-server test, and the contract
- Out: canvases that already hold such content, which load as they are
- Deferred: none

## Assumptions
- No client writes list content into a sticky map. `Y.Map` has no list API. Impact if wrong: the server refuses that client's edits.

## Risks
- A real client could write list content into a sticky map: likelihood low, impact high. Mitigation: the full suite and Playwright run real clients.

## Dependencies
- Upstream: ADR-0020, ADR-0127
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - yjs-sticky-list-content | ravintio-implement | schema check fix with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:30 PM UTC
