# Design - 0000041-undo-sticky-delete

## Feature
- Problem: one click on **Delete** removes a sticky for everyone, with no way back. A slip costs the group its work.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000040)
- Feature ID: 0000041-undo-sticky-delete
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.0 (minor, a new user action). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an editor, I undo my own sticky delete. A slip then costs nothing.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the story.
- Constraints: ADR-0025, ADR-0020
- Integrations: none

## Architecture Layer
- Latency target: the restore reaches other browsers as any edit does
- Availability target: unchanged
- Scalability target: not constrained
- Security: a viewer sees no undo. The server checks the restore as any update.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: a new `deleteUndo.ts` deletes a sticky in a transaction with its own origin. A `Y.UndoManager` tracks that origin only.
  - canvas-web: after a delete, the page shows an **Undo delete** button and announces the sticky. Ctrl+Z or Cmd+Z outside a text field also undoes.
  - canvas-web: an undo restores the sticky with its fields, announces it, and focuses its **Edit** button.
- Dependency order: the undo module, the page, then docs.
- Data ownership: board-model owns the sticky format. The restore writes the same map the delete removed.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: undo of the person's own deletes, the button, the keys, the announcements, and docs
- Out: undo of edits and moves, redo, and undo of another person's delete
- Deferred: none

## Assumptions
- Deletes are rare, so the undo stack can hold every delete of the page visit. Impact if wrong: a long visit holds more memory.

## Risks
- Ctrl+Z on the page clashes with text undo in a field: likelihood medium, impact medium. Mitigation: the page ignores the keys inside an input, a textarea, a select, or editable text.

## Dependencies
- Upstream: row 0000002 (edit, move, and delete)
- Downstream: none
- Approved dependencies: none new. `yjs` is already a dependency.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - undo-sticky-delete | ravintio-implement | Undo module, page change, and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 04:49 AM UTC
