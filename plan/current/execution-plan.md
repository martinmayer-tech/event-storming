# Execution Plan - Re-invite keeps streams

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000068-reinvite-keeps-streams
**Version:** 0.24.23
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-same-role-reinvite.md](requirements/req-001-same-role-reinvite.md) | A same-role re-invite closes nothing |
| [req-002-role-change-keeps-stream.md](requirements/req-002-role-change-keeps-stream.md) | A role change keeps event streams open |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Connections closed by a same-role re-invite | 0 | Route test and feed probe |
| NFR-002 | Security | Streams left open after a removal or revocation | 0 | Existing and new stream tests |

## API Summary

No route shape change. `openapi.yaml` states the close rules.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | Share a canvas, or change a member's role | 0000068-reinvite-keeps-streams |
| GET | `/api/v1/canvases/{canvasId}/events` | The JSON event stream | 0000068-reinvite-keeps-streams |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Member | sync-server | `role` | Unchanged on a same-role re-invite |

## Component Interactions

```mermaid
flowchart LR
  Invite[PUT invites] -->|putInvite| Store[Access store]
  Invite -->|closeConnections cause| Hub[Connection hub]
  Hub -->|access-lost only| Streams[Event streams]
  Hub -->|any cause| Yjs[Yjs connections]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/access.test.ts` checks `putInvite` outcomes | U1 |
| Behaviour change | `src/sync-server/test/api.test.ts` checks the invite route closes | U1 |
| Behaviour change | `src/sync-server/test/events.test.ts` checks stream closes | U2 |
| Output change | `src/sync-server/test/agent-api.test.ts`, `sync-server.test.ts`, `access-race.test.ts`, and `src/agent-mcp/test/changes-tool.test.ts` call `closeConnections` with the default cause. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `521b323`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/access.ts` | e235f3a | U1 |
| `src/sync-server/src/api.ts` | 69c3338 | U1 |
| `src/sync-server/test/access.test.ts` | d006896 | U1 |
| `src/sync-server/test/api.test.ts` | b395882 | U1 |
| `src/sync-server/src/index.ts` | e235f3a | U2 |
| `src/sync-server/src/events.ts` | de83ad8 | U2 |
| `src/sync-server/test/events.test.ts` | 3ec46c1 | U2 |
| `src/sync-server/docs/openapi.yaml` | f073db9 | U3 |
| `src/sync-server/component.yml` | dda1228 | U3 |
| `src/sync-server/docs/interface-contract.md` | dda1228 | U3 |
| `src/sync-server/docs/test-coverage.md` | dda1228 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Same-role re-invite (sync-server, REQ-001)

- Store and route tests, then the `unchanged` outcome.

### U2 - Close cause (sync-server, REQ-002)

- A stream test across a role change and a removal, then the cause.

### U3 - Living docs

- The manifest, contract, coverage, `openapi.yaml`, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/access.ts`, `src/sync-server/src/api.ts`, `src/sync-server/test/access.test.ts`, `src/sync-server/test/api.test.ts` | 1 | U2 edits the route call U1 changes | test database |
| U2 | U1 | `src/sync-server/src/index.ts`, `src/sync-server/src/events.ts`, `src/sync-server/src/api.ts`, `src/sync-server/test/events.test.ts` | 2 | Shares `api.ts` with U1 | none |
| U3 | U2 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Both roles read the stream the same way. See A-001 in the risk register.
