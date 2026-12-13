# Execution Plan - Progress length unit

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000093-progress-length-unit
**Version:** 0.24.48
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-progress-length-unit.md](requirements/req-001-progress-length-unit.md) | The progress check counts code points |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Bodies that fit the schema limits but get refused | 0 | Route test and probe |

## API Summary

No route change. The limits keep their numbers.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Counts the step id and event names in code points | 0000093-progress-length-unit |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Progress record | sync-server | `stepId`, `events` | checked before any write |

## Component Interactions

```mermaid
flowchart LR
  Client -->|PUT| Route[progress route]
  Route --> Check[isProgressRecord]
  Check -->|past the code point limit| Refuse[400 invalid-body]
  Check -->|valid| Store[progress store]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. `tutorial-progress-store.test.ts:35` and `:41` use ASCII, which counts the same in both units. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9fc1bee`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/tutorialProgress.ts` | 9fc1bee | U1 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | 9fc1bee | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Count code points (sync-server, REQ-001)

- A route test, then the check.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/test/tutorial-progress-api.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client relies on the UTF-16 count. See A-001 in the risk register.
