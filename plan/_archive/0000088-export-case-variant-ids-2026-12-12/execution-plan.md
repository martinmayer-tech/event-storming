# Execution Plan - Export case-variant ids

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000088-export-case-variant-ids
**Version:** 0.24.43
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-export-case-variant-ids.md](requirements/req-001-export-case-variant-ids.md) | Every export imports again |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Export files that import refuses | 0 | Round-trip test and probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/export` | Writes one sticky per case-folded id | 0000088-export-case-variant-ids |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas file | board-model | `stickies[].id` | read from the live document |

## Component Interactions

```mermaid
flowchart LR
  Doc[Canvas document] --> Export[exportCanvas]
  Export -->|first per case-folded id| File[Canvas file]
  File --> Import[parseCanvasJson]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/canvas-json.test.ts:71` exports distinct ids. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `f4f1bef`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/canvasJson.ts` | f073db9 | U1 |
| `src/board-model/test/canvas-json.test.ts` | f073db9 | U1 |
| `src/board-model/component.yml` | f073db9 | U2 |
| `src/board-model/docs/interface-contract.md` | f073db9 | U2 |
| `src/board-model/docs/test-coverage.md` | f073db9 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - One sticky per case-folded id (board-model, REQ-001)

- A round-trip test with a case-variant pair, then the export change.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/canvasJson.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A case-variant pair comes only from an older import or a raw Yjs write. See A-001 in the risk register.
