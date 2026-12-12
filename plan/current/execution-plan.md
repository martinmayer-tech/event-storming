# Execution Plan - Import status announcement

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000056-import-status-announcement
**Version:** 0.24.11
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-import-status-in-tree.md](requirements/req-001-import-status-in-tree.md) | The import status line stays in the accessibility tree |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | Serious or critical axe-core issues on the page | 0 | Playwright accessibility spec |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | none | 0000056-import-status-announcement |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  File[Chosen file] --> Import[handleFile]
  Import -->|text| Status[Status line in the tree]
  Status --> Reader[Screen reader]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/canvas-json-controls.test.tsx` reads the status line | U1 |
| Output change | `src/e2e/tests/json-exchange.spec.ts` filters status lines by "Imported" | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins the control test file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `44b4ccc`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/CanvasJsonControls.tsx` | 7a3bdcd | U1 |
| `src/canvas-web/test/canvas-json-controls.test.tsx` | 7a3bdcd | U1 |
| `src/canvas-web/component.yml` | 44b4ccc | U2 |
| `src/canvas-web/docs/interface-contract.md` | 44b4ccc | U2 |
| `src/canvas-web/docs/test-coverage.md` | 44b4ccc | U2 |
| `docs/decisions-index.md` | 44b4ccc | U2 |
| `docs/component-registry.md` | 44b4ccc | U2 |
| `docs/architecture-overview.md` | 44b4ccc | U2 |
| `docs/dependency-graph.md` | 44b4ccc | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Status line in the tree (canvas-web, REQ-001)

- A control test for the empty line and the same element after an import, then the attribute change.

### U2 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/CanvasJsonControls.tsx`, `src/canvas-web/test/canvas-json-controls.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- None.
