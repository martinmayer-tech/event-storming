# Execution Plan - Stream empty note

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000086-stream-empty-note
**Version:** 0.24.41
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-stream-empty-note.md](requirements/req-001-stream-empty-note.md) | Stream events omit an empty note |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | `sticky.added` events that break the `Sticky` schema | 0 | Event stream test |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/events` | The event stream WebSocket | 0000086-stream-empty-note |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky | sync-server | `note` | read from the live document |

## Component Interactions

```mermaid
flowchart LR
  Writer[Yjs writer] --> Doc[Canvas document]
  Doc --> Read[events readSticky]
  Read -->|empty note dropped| Stream[sticky.added]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/events.test.ts:276` checks `sticky.added` from board-model writes. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `78e4c0a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/events.ts` | 2e1dc91 | U1 |
| `src/sync-server/test/events.test.ts` | 2e1dc91 | U1 |
| `src/sync-server/component.yml` | 9b68c04 | U2 |
| `src/sync-server/docs/interface-contract.md` | 9b68c04 | U2 |
| `src/sync-server/docs/test-coverage.md` | 9b68c04 | U2 |
| `src/sync-server/docs/openapi.yaml` | 9b68c04 | U2 |
| `docs/agent-api.md` | 9b68c04 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Drop the empty note (sync-server, REQ-001)

- A stream test with a raw Yjs map, then the read.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/events.ts`, `src/sync-server/test/events.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No reader relies on the empty note. See A-001 in the risk register.
