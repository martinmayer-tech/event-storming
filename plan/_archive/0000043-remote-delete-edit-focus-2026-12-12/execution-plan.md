# Execution Plan - Edit focus after a remote delete

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000043-remote-delete-edit-focus
**Version:** 0.24.1
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-remote-delete-edit-focus.md](requirements/req-001-remote-delete-edit-focus.md) | Focus and an announcement after a remote delete of the sticky under edit |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | New axe-core violations after a remote delete closes the form | 0 | A browser run with axe-core |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000043-remote-delete-edit-focus |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Remote[Other client delete] -->|Yjs update| List[Sticky list]
  List -->|sticky under edit gone| Effect[Focus effect]
  Effect --> Live[Live region]
  Effect --> Focus[Next Edit button or Sticky text]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/CanvasPage.tsx` | `src/canvas-web/test/edit-move-delete.test.tsx`, `src/canvas-web/test/canvas-page.test.tsx`, `src/canvas-web/test/delete-undo.test.tsx` | U1 |
| Output change: the live region | `src/e2e/tests/shared-changes.spec.ts`, `src/e2e/tests/keyboard.spec.ts` read the page | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. Tests join `src/canvas-web/test/edit-move-delete.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `fd63568`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/CanvasPage.tsx` | d5fd898 | U1 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | 678bc5e | U1 |
| `src/canvas-web/component.yml` | d5fd898 | U2 |
| `src/canvas-web/docs/interface-contract.md` | d5fd898 | U2 |
| `src/canvas-web/docs/test-coverage.md` | d5fd898 | U2 |
| `docs/decisions-index.md` | fd63568 | U2 |
| `docs/component-registry.md` | fd63568 | U2 |
| `docs/dependency-graph.md` | fd63568 | U2 |
| `docs/architecture-overview.md` | fd63568 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Edit focus after a remote delete (canvas-web, REQ-001)

- The page effect, with tests that delete from a second Y.Doc.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A person who moved focus elsewhere wants it left there. See A-001 in the risk register.
