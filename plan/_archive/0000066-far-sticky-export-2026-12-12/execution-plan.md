# Execution Plan - Far sticky export

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000066-far-sticky-export
**Version:** 0.24.21
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-export-reimports.md](requirements/req-001-export-reimports.md) | An export clamps each coordinate, so the file imports again in full |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Exports that fail their own import | 0 | Round-trip test and a REST probe |

## API Summary

No route change. `openapi.yaml` states the clamp on `CanvasFile`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/export` | Export a canvas file | 0000066-far-sticky-export |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas file | board-model | `stickies[].x`, `stickies[].y` | Clamped to the coordinate range |

## Component Interactions

```mermaid
flowchart LR
  Doc[Canvas document] -->|exportCanvas clamp| File[Canvas file]
  File -->|parseCanvasJson| Import[Import]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/canvas-json.test.ts` checks export and import | U1 |
| Output change | `src/board-model/test/sticky-note.test.ts`, `src/canvas-web/test/canvas-json-controls.test.tsx`, and `src/canvas-web/test/delete-undo.test.tsx` export in-range stickies. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `dda1228`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/canvasJson.ts` | 994b767 | U1 |
| `src/board-model/test/canvas-json.test.ts` | 994b767 | U1 |
| `src/sync-server/docs/openapi.yaml` | dda1228 | U2 |
| `src/board-model/component.yml` | 994b767 | U2 |
| `src/board-model/docs/interface-contract.md` | 994b767 | U2 |
| `src/board-model/docs/test-coverage.md` | 994b767 | U2 |
| `src/board-model/docs/data-contract.md` | 994b767 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Export clamp (board-model, REQ-001)

- A round-trip test with a stored far sticky, then the clamp.

### U2 - Living docs

- The manifest, contracts, coverage, `openapi.yaml`, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/canvasJson.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | Only code unit | none |
| U2 | U1 | `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `src/board-model/docs/data-contract.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A far sticky at the range edge beats a failed import. See A-001 in the risk register.
