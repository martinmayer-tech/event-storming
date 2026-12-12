# Execution Plan - Undo delete one step

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000062-undo-delete-one-step
**Version:** 0.24.17
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-undo-restored-id.md](requirements/req-001-undo-restored-id.md) | One undo answers the id of the sticky it restored |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Undos that name a sticky other than the one restored | 0 | Hook tests and the browser check |

## API Summary

No route change.

## Data Model Summary

No stored data changes. The sticky id lives in the in-memory stack item meta.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Stack item | canvas-web | meta `id` | One per page delete |

## Component Interactions

```mermaid
flowchart LR
  Remove[remove] -->|meta id on the new item| Stack[Y.UndoManager stack]
  Undo[undo] -->|manager.undo| Stack
  Stack -->|stack-item-popped names the applied item| Undo
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/delete-undo.test.tsx` checks the undo announcement | U1 |
| Output change | none found. A plain undo answers the same id. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `c62ddc9`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/deleteUndo.ts` | d5fd898 | U1 |
| `src/canvas-web/test/delete-undo.test.tsx` | d5fd898 | U1 |
| `src/canvas-web/component.yml` | ac70afd | U2 |
| `src/canvas-web/docs/interface-contract.md` | ac70afd | U2 |
| `src/canvas-web/docs/test-coverage.md` | ac70afd | U2 |
| `docs/decisions-index.md` | c62ddc9 | U2 |
| `docs/component-registry.md` | c62ddc9 | U2 |
| `docs/architecture-overview.md` | c62ddc9 | U2 |
| `docs/dependency-graph.md` | c62ddc9 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Undo restored id (canvas-web, REQ-001)

- A test where a deleted sticky comes back before the undo, then the hook change.

### U2 - Living docs

- The canvas-web manifest, contract, and coverage, the decisions index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/deleteUndo.ts`, `src/canvas-web/test/delete-undo.test.tsx` | 1 | U2 documents U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Y.UndoManager fires `stack-item-popped` once per undo. See A-001 in the risk register.
