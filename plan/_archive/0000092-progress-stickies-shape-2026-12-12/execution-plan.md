# Execution Plan - Progress stickies shape

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000092-progress-stickies-shape
**Version:** 0.24.47
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-progress-stickies-shape.md](requirements/req-001-progress-stickies-shape.md) | The record check refuses a non-object start sticky |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Stored records that the spec forbids | 0 | Route test and probe |

## API Summary

No route change. The existing 400 `invalid-body` carries the refusal.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Refuses a non-object start sticky | 0000092-progress-stickies-shape |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Progress record | sync-server | `start.stickies` | checked before any write |

## Component Interactions

```mermaid
flowchart LR
  Client -->|PUT| Route[progress route]
  Route --> Check[isProgressRecord]
  Check -->|non-object sticky| Refuse[400 invalid-body]
  Check -->|valid| Store[progress store]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `tutorial-progress-api.test.ts:115`, `:147`, and `:157` send a string start sticky. U1 makes each an object. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `e4e17a2`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/tutorialProgress.ts` | 9b68c04 | U1 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | 9b68c04 | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse a non-object start sticky (sync-server, REQ-001)

- A route test, then the check.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/test/tutorial-progress-api.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- canvas-web writes only objects in the list. See A-001 in the risk register.
