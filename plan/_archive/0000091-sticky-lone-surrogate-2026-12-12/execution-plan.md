# Execution Plan - Sticky lone surrogate

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000091-sticky-lone-surrogate
**Version:** 0.24.46
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sticky-lone-surrogate.md](requirements/req-001-sticky-lone-surrogate.md) | Sticky checks refuse a lone surrogate |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Sticky route answers that differ from the stored sticky | 0 | Route test and probe |

## API Summary

No route change. Existing 400 codes carry the refusal.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/stickies` | Refuses a lone surrogate | 0000091-sticky-lone-surrogate |
| PATCH | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | Refuses a lone surrogate | 0000091-sticky-lone-surrogate |
| POST | `/api/v1/canvases/{canvasId}/import` | Refuses a file with a lone surrogate | 0000091-sticky-lone-surrogate |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky input | board-model | `text`, `note` | checked before any write |

## Component Interactions

```mermaid
flowchart LR
  Agent -->|POST or PATCH| Route[sticky route]
  Route --> Check[textReason, noteReason]
  Check -->|lone surrogate| Refuse[400 invalid-sticky]
  File[Canvas file] --> Parse[parseCanvasJson]
  Parse -->|lone surrogate| RefuseFile[400 invalid-canvas-file]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test sends a lone surrogate in sticky text. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `db5f991`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/schema.ts` | 994b767 | U1 |
| `src/board-model/src/canvasJson.ts` | 021489e | U1 |
| `src/board-model/test/schema.test.ts` | 994b767 | U1 |
| `src/board-model/test/canvas-json.test.ts` | 021489e | U1 |
| `src/sync-server/test/canvas-api.test.ts` | 994b767 | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse a lone surrogate (board-model, REQ-001)

- Parser and route tests, then the checks.

### U2 - Living docs

- The manifests, contracts, coverage, OpenAPI, agent guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/schema.ts`, `src/board-model/src/canvasJson.ts`, `src/board-model/test/schema.test.ts`, `src/board-model/test/canvas-json.test.ts`, `src/sync-server/test/canvas-api.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client sends a lone surrogate on purpose. See A-001 in the risk register.
