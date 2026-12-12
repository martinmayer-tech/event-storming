# Design - 0000062-undo-delete-one-step

## Feature
- Problem: after a deleted sticky comes back by import or from another client, one undo can restore another sticky and announce the wrong one.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000061)
- Feature ID: 0000062-undo-delete-one-step
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.17, and the product 0.24.17.

## Product Layer
- User stories:
  - US-001: As an editor, one undo announces and focuses the sticky it restored, even after a deleted sticky came back.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0056
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: one id per stack item
- Security: unchanged
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: `remove` stores the sticky id in the new stack item's `meta`. `undo` answers the id from the item that the `stack-item-popped` event names. The `ids` array goes.
- Dependency order: canvas-web, then docs.
- Data ownership: board-model owns the document shape. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `deleteUndo.ts`, its tests, and docs
- Out: changing how Y.UndoManager skips a no-op item
- Deferred: none

## Assumptions
- Y.UndoManager fires `stack-item-popped` once per call, for the item it applied. Impact if wrong: the answer names no sticky, and the page announces nothing.

## Risks
- A Yjs upgrade changes the popped event: likelihood low, impact low. Mitigation: the new test covers the skip case.

## Dependencies
- Upstream: ADR-0056
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - undo-restored-id | ravintio-implement | Hook change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 2:50 PM UTC
