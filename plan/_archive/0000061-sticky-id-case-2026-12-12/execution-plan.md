# Execution Plan - Sticky id case

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000061-sticky-id-case
**Version:** 0.18.4
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-import-id-case.md](requirements/req-001-import-id-case.md) | An import stores lower-case ids and treats case variants as one id |
| [req-002-rest-id-case.md](requirements/req-002-rest-id-case.md) | The REST routes find a stored sticky in any case |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Integrity | Stickies a case variant adds on re-import | 0 | Import tests |
| NFR-002 | Performance | Import time for 10,000 stickies | unchanged within 10% | The existing import sync test |

## API Summary

No route change. The sticky routes keep their shapes.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET, PATCH, DELETE | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | Read, change, or delete one sticky | 0000061-sticky-id-case |

## Data Model Summary

No stored key changes. New imports store lower-case keys.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky | board-model | `id` | Key of the `stickies` map |

## Component Interactions

```mermaid
flowchart LR
  File[Canvas file] -->|parseCanvasJson lowercases ids| Import[importCanvas]
  Import -->|skips any-case match| Doc[Y.Doc stickies]
  Rest[REST sticky route] -->|findSticky in lower case| Doc
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/canvas-json.test.ts` checks the parsed id and the duplicate error | U1 |
| Behaviour change | `src/sync-server/test/canvas-api.test.ts` checks the sticky routes | U2 |
| Output change | none found. Lower-case ids parse as before. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `ac70afd`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/canvasJson.ts` | de83ad8 | U1 |
| `src/board-model/test/canvas-json.test.ts` | de83ad8 | U1 |
| `src/sync-server/src/canvasApi.ts` | 868982f | U2 |
| `src/sync-server/test/canvas-api.test.ts` | 69c3338 | U2 |
| `src/board-model/component.yml` | b6fa8f4 | U3 |
| `src/sync-server/component.yml` | 7ce7ed3 | U3 |
| `src/board-model/docs/interface-contract.md` | b6fa8f4 | U3 |
| `src/sync-server/docs/interface-contract.md` | 7ce7ed3 | U3 |
| `src/board-model/docs/test-coverage.md` | e6e867b | U3 |
| `src/sync-server/docs/test-coverage.md` | e6e867b | U3 |
| `docs/decisions-index.md` | ac70afd | U3 |
| `docs/component-registry.md` | ac70afd | U3 |
| `docs/architecture-overview.md` | ac70afd | U3 |
| `docs/dependency-graph.md` | ac70afd | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Import id case (board-model, REQ-001)

- Parser and import tests for upper-case ids and case variants, then the change.

### U2 - REST id case (sync-server, REQ-002)

- Route tests on an upper-case stored key, then the lookup change.

### U3 - Living docs

- The board-model and sync-server manifests, contracts, and coverage, the registry, the overview, the graph, the decisions index, and the agent API docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/canvasJson.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | U2 imports the built board-model | none |
| U2 | U1 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/test/canvas-api.test.ts` | 2 | Needs U1 | test database |
| U3 | U2 | `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/board-model/docs/interface-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md`, `docs/agent-api.md`, `docs/api-index.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Only earlier imports stored an upper-case key. See A-001 in the risk register.
