# Execution Plan - Chat store pruning

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000040-chat-store-pruning
**Version:** 0.18.2
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-store-pruning.md](requirements/req-001-chat-store-pruning.md) | The chat store drops expired canvases and idle senders, and keeps reader cursors valid |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Scalability | Canvases held after the last message expires | 0, one sweep after 24 h | REQ-001 AC-1 test and a scratch run |
| NFR-002 | Performance | Sweeps per minute | at most 1 | REQ-001 test with a fake clock |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000040-chat-store-pruning |

## Data Model Summary

No stored data change. The in-memory store gains a sequence floor.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Chat store, in memory | sync-server | canvas id, `lastSeq`, sequence floor | none |

## Component Interactions

```mermaid
flowchart LR
  Api[chat routes] --> Store[chat store]
  Store -->|send limit| Limiter[createRateLimiter]
  Store -->|once a minute| Sweep[sweep]
  Sweep -->|empty canvas| Floor[sequence floor]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/sync-server/src/chat.ts` | `src/sync-server/test/chat-store.test.ts`, `src/sync-server/test/chat-api.test.ts` | U1 |
| Output change: docs | none found | U2 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `2baedaf`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/chat.ts` | 676fb02 | U1 |
| `src/sync-server/test/chat-store.test.ts` | 676fb02 | U1 |
| `src/sync-server/component.yml` | e235f3a | U2 |
| `src/sync-server/docs/interface-contract.md` | e235f3a | U2 |
| `src/sync-server/docs/test-coverage.md` | e235f3a | U2 |
| `docs/decisions-index.md` | 2baedaf | U2 |
| `docs/component-registry.md` | 2baedaf | U2 |
| `docs/dependency-graph.md` | 2baedaf | U2 |
| `docs/architecture-overview.md` | 2baedaf | U2 |
| `docs/api-index.md` | e235f3a | U2 |
| `docs/agent-api.md` | e235f3a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat store pruning (sync-server, REQ-001)

- The sweep, the limiter, the floor, and `size()`. Tests use a fake clock.

### U2 - Living docs

- The sync-server manifest, interface contract, and coverage, and the overview and API docs.
- Deviation: the decisions index passed its 400-word limit. ADR-0055 raises the limit to 800.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/chat.ts`, `src/sync-server/test/chat-store.test.ts` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/agent-api.md`, `docs/manifest/decisions-index.md.yml`, `docs/adr/0055-decisions-index-word-limit.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A server with no chat calls needs no sweep. See A-001 in the risk register.
