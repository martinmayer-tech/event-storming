# Execution Plan - Undo sticky delete

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000041-undo-sticky-delete
**Version:** 0.24.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-undo-sticky-delete.md](requirements/req-001-undo-sticky-delete.md) | An editor undoes their own sticky delete with a button or keys |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | New axe-core violations with **Undo delete** shown | 0 | A browser run with axe-core |
| NFR-002 | Collaboration | A restore reaches a second browser | within 2 s on a local run | A two-browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000041-undo-sticky-delete |

## Data Model Summary

No format change. The restore writes the sticky map the delete removed.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky, in the Yjs `stickies` root | board-model format, sync-server storage | id, kind, text, note, x, y, createdAt | none |

## Component Interactions

```mermaid
flowchart LR
  Delete[Delete button] -->|delete origin| Doc[Yjs stickies root]
  Undo[Undo delete or Ctrl+Z] --> Manager[Y.UndoManager]
  Manager -->|restore| Doc
  Doc -->|update| Server[sync-server check]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/CanvasPage.tsx` | `src/canvas-web/test/edit-move-delete.test.tsx`, `src/canvas-web/test/canvas-page.test.tsx` | U1 |
| Output change: the live region and a new button | `src/e2e/tests/keyboard.spec.ts`, `src/e2e/tests/a11y.spec.ts`, `src/e2e/tests/shared-changes.spec.ts` read the page | U1 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | `src/canvas-web/test/delete-undo.test.tsx` | U1 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `969922a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/deleteUndo.ts` | new | U1 |
| `src/canvas-web/src/CanvasPage.tsx` | 7c201f5 | U1 |
| `src/canvas-web/test/delete-undo.test.tsx` | new | U1 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | 678bc5e | U1 |
| `src/canvas-web/component.yml` | 2baedaf | U2 |
| `src/canvas-web/docs/interface-contract.md` | 2baedaf | U2 |
| `src/canvas-web/docs/test-coverage.md` | 2baedaf | U2 |
| `docs/decisions-index.md` | 969922a | U2 |
| `docs/component-registry.md` | 969922a | U2 |
| `docs/dependency-graph.md` | 969922a | U2 |
| `docs/architecture-overview.md` | 969922a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Undo sticky delete (canvas-web, REQ-001)

- `deleteUndo.ts`, the page button, the keys, the announcements, and focus. Tests use a real Y.Doc and a second doc for remote changes.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/deleteUndo.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/delete-undo.test.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The stack can hold every delete of a visit. See A-001 in the risk register.
