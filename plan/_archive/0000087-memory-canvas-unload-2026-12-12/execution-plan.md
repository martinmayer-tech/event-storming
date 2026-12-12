# Execution Plan - Memory canvas unload

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000087-memory-canvas-unload
**Version:** 0.24.42
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-memory-canvas-unload.md](requirements/req-001-memory-canvas-unload.md) | A memory-mode canvas survives its unload |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Memory-mode canvases that lose content on unload | 0 | Server test and probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/stickies` | Reads the reloaded canvas | 0000087-memory-canvas-unload |

## Data Model Summary

No stored schema changes. Memory mode keeps the full Yjs state per canvas.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | canvas id, Yjs state | loaded by Hocuspocus |

## Component Interactions

```mermaid
flowchart LR
  Client[Last client leaves] --> Hp[Hocuspocus]
  Hp -->|store| Mem[Memory document store]
  Hp -->|unload| Gone[Canvas unloaded]
  Next[Next load] --> Hp
  Hp -->|fetch| Mem
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test relies on a canvas that empties on unload. | U1 |
| Output change | `src/sync-server/test/storage.test.ts:191` counts `canvas-stored` on a PostgreSQL server only. It stays green. | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `38a7e11`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/storage.ts` | e235f3a | U1 |
| `src/sync-server/src/index.ts` | 57a6b72 | U1 |
| `src/sync-server/test/sync-server.test.ts` | d6e1264 | U1 |
| `src/sync-server/component.yml` | 38a7e11 | U2 |
| `src/sync-server/docs/interface-contract.md` | 38a7e11 | U2 |
| `src/sync-server/docs/quirks.md` | a7d9582 | U2 |
| `src/sync-server/docs/test-coverage.md` | 38a7e11 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Memory document store (sync-server, REQ-001)

- A server test that unloads a canvas and loads it again, then the store and its wiring.

### U2 - Living docs

- The manifest, contract, quirks, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/storage.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/sync-server.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/quirks.md`, `src/sync-server/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No test relies on a memory canvas that empties on unload. See A-001 in the risk register.
