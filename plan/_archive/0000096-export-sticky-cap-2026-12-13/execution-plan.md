# Execution Plan - Export sticky cap

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000096-export-sticky-cap
**Version:** 0.24.51
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-export-sticky-cap.md](requirements/req-001-export-sticky-cap.md) | The parser takes any sticky count under the file cap |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Exports under the file cap that fail to import | 0 | Round-trip test and probe |

## API Summary

No route change. Import accepts more files than before.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/import` | Takes any sticky count under the file cap | 0000096-export-sticky-cap |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas file | board-model | `stickies` | parsed before any write |

## Component Interactions

```mermaid
flowchart LR
  Export[exportCanvas] -->|file| Parse[parseCanvasJson]
  Parse -->|over 5 MB| Refuse[CanvasJsonError]
  Parse -->|any count| Import[importCanvas, batches of 250]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/canvas-json.test.ts:186` expects 10,001 stickies to fail. U1 rewrites it. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6d1c357`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/canvasJson.ts` | e4e17a2 | U1 |
| `src/board-model/test/canvas-json.test.ts` | e4e17a2 | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Drop the sticky count cap (board-model, REQ-001)

- A round-trip test, then the parser change.

### U2 - Living docs

- The manifest, contracts, coverage, OpenAPI, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/canvasJson.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/data-contract.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A canvas export stays under 5 MB in normal use. See A-001 in the risk register.
