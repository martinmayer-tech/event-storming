# Execution Plan - Far sticky centring

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000064-far-sticky-centre
**Version:** 0.24.19
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-coordinate-range.md](requirements/req-001-coordinate-range.md) | Every sticky input path refuses a coordinate past 1e8 |
| [req-002-move-clamp.md](requirements/req-002-move-clamp.md) | A drag or nudge keeps the sticky within the range |
| [req-003-mcp-coordinate-range.md](requirements/req-003-mcp-coordinate-range.md) | The MCP sticky tools state and enforce the range |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | New or moved stickies the view cannot centre | 0 | Model, route, tool, and page tests |

## API Summary

No route change. `openapi.yaml` adds `minimum` and `maximum` to the sticky input coordinates.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST, PATCH | `/api/v1/canvases/{canvasId}/stickies[/{stickyId}]` | Add or change a sticky | 0000064-far-sticky-centre |
| POST | `/api/v1/canvases/{canvasId}/import` | Import a canvas file | 0000064-far-sticky-centre |

## Data Model Summary

No stored data changes. The stored-document check keeps finite only.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky | board-model | `x`, `y` | Inputs bounded to the coordinate range |

## Component Interactions

```mermaid
flowchart LR
  Page[canvas-web move] -->|clamp| Model[board-model checks]
  Rest[REST sticky routes] -->|body parsers| Model
  File[Canvas file] -->|parseCanvasJson| Model
  Mcp[agent-mcp schema] -->|range| Rest
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/board-model.test.ts`, `schema.test.ts`, and `canvas-json.test.ts` check coordinates | U1 |
| Behaviour change | `src/sync-server/test/canvas-api.test.ts` checks the sticky routes | U2 |
| Behaviour change | `src/agent-mcp/test/sticky-tools.test.ts` checks the sticky schemas | U3 |
| Behaviour change | `src/canvas-web/test/keyboard-move.test.tsx` checks Move mode | U4 |
| Output change | `src/canvas-web/test/viewport.test.ts` centres 1e300, which stays a viewport case. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1 to U4 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `02cb101`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/index.ts` | b6fa8f4 | U1 |
| `src/board-model/src/schema.ts` | de83ad8 | U1 |
| `src/board-model/src/canvasJson.ts` | c62ddc9 | U1 |
| `src/board-model/test/board-model.test.ts` | 88ba374 | U1 |
| `src/board-model/test/schema.test.ts` | de83ad8 | U1 |
| `src/board-model/test/canvas-json.test.ts` | c62ddc9 | U1 |
| `src/sync-server/test/canvas-api.test.ts` | c62ddc9 | U2 |
| `src/sync-server/docs/openapi.yaml` | 868982f | U2 |
| `src/agent-mcp/src/schemas.ts` | de83ad8 | U3 |
| `src/agent-mcp/test/sticky-tools.test.ts` | 676fb02 | U3 |
| `src/canvas-web/src/CanvasPage.tsx` | 833724e | U4 |
| `src/canvas-web/test/keyboard-move.test.tsx` | 678bc5e | U4 |
| `src/canvas-web/src/StickyEditForm.tsx` | 678bc5e | U6 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | 96dfa6c | U6 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Coordinate range (board-model, REQ-001)

- Model, parser, and file tests at the range edge, then the checks.

### U2 - REST range (sync-server, REQ-001)

- A route test for 400 `invalid-sticky`, then the `openapi.yaml` range.

### U3 - MCP range (agent-mcp, REQ-003)

- A tool test for the schema and the refusal, then the schema change.

### U4 - Move clamp (canvas-web, REQ-002)

- A Move mode test at the edge, then the clamp.

### U6 - Edit form range (canvas-web, REQ-002)

- Edit form tests for a far X and for an older far sticky, then the form change. P2 found this write path after U5.

### U5 - Living docs

- The four manifests, contracts, coverage, and data contract, the decisions index, the MCP guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/index.ts`, `src/board-model/src/schema.ts`, `src/board-model/src/canvasJson.ts`, `src/board-model/test/board-model.test.ts`, `src/board-model/test/schema.test.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | U2 to U4 import the new constant | none |
| U2 | U1 | `src/sync-server/test/canvas-api.test.ts`, `src/sync-server/docs/openapi.yaml` | 2 | none | test database |
| U3 | U1 | `src/agent-mcp/src/schemas.ts`, `src/agent-mcp/test/sticky-tools.test.ts` | 2 | none | port of the test sync server, picked free |
| U4 | U1 | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/keyboard-move.test.tsx` | 2 | none | none |
| U6 | U4 | `src/canvas-web/src/StickyEditForm.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx` | 3 | Found after U5 | none |
| U5 | U2, U3, U4 | `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/agent-mcp/component.yml`, `src/canvas-web/component.yml`, `src/board-model/docs/data-contract.md`, `src/board-model/docs/interface-contract.md`, `src/agent-mcp/docs/interface-contract.md`, `src/canvas-web/docs/interface-contract.md`, the four `docs/test-coverage.md` files, `docs/agent-mcp.md`, `docs/agent-api.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 to U4 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No real canvas holds a sticky past 1e8. See A-001 in the risk register.
