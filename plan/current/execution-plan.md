# Execution Plan - Offline diff sync

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000071-offline-diff-sync
**Version:** 0.24.26
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-offline-diff-sync.md](requirements/req-001-offline-diff-sync.md) | An offline diff up to 16 MiB syncs |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | 1009 closes for an offline diff of 3,000 full stickies | 0 | Provider test |
| NFR-002 | Security | Largest inbound Yjs frame | 16 MiB | Raw socket test |

## API Summary

No route change. The Yjs socket cap rises.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| WebSocket | `/` | Syncs the canvas | 0000071-offline-diff-sync |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | Yjs state | Unchanged |

## Component Interactions

```mermaid
flowchart LR
  Page[Provider back online] -->|SyncStep2 up to 16 MiB| Socket[Yjs socket]
  Socket -->|over 16 MiB| Close[1009 close]
  Socket --> Doc[Canvas document]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/import-sync.test.ts` syncs imports through the server | U1 |
| Output change | `src/sync-server/test/events.test.ts` checks the stream's own 1 MiB cap. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `128bf4e`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/index.ts` | 2e1dc91 | U1 |
| `src/sync-server/test/import-sync.test.ts` | d006896 | U1 |
| `src/sync-server/docs/openapi.yaml` | 128bf4e | U2 |
| `src/sync-server/component.yml` | 128bf4e | U2 |
| `src/sync-server/docs/interface-contract.md` | 128bf4e | U2 |
| `src/sync-server/docs/test-coverage.md` | 128bf4e | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Yjs socket cap (sync-server, REQ-001)

- A provider test across a disconnect and a raw frame test, then the cap.

### U2 - Living docs

- The manifest, contract, coverage, ADR-0012 and ADR-0021 notes, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/index.ts`, `src/sync-server/test/import-sync.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A canvas a person builds offline stays under 16 MiB. See A-001 in the risk register.
