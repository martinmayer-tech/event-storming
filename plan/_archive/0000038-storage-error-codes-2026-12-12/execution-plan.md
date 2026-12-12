# Execution Plan - Storage error codes

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000038-storage-error-codes
**Version:** 0.18.1
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-storage-error-logs.md](requirements/req-001-storage-error-logs.md) | A failed tutorial progress query or history page read logs `storage-error` with its pg code |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Observability | Failed progress and history page queries with a code in the log | 100 % | REQ-001 AC-1 tests and a live run |

## API Summary

No route change. A failed query still answers 500 `server-error`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000038-storage-error-codes |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Api[canvasApi] --> Store[progress or history store]
  Store -->|query| Pg[(PostgreSQL)]
  Store -->|on failure| Log[storage-error with code]
  Api -->|500| Client[client]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Signature change: `createPostgresTutorialProgressStore` | `src/sync-server/test/tutorial-progress-store.test.ts` | U1 |
| Signature change: `createPostgresHistoryStore` | `src/sync-server/test/history-store.test.ts` | U1 |
| Behaviour change: `src/sync-server/src/access.ts`, `agentTokens.ts`, `storage.ts` | none found that reads `errorCode` | U1 |
| Output change: docs | none found | U2 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | `src/sync-server/test/storage-error.test.ts` | U1 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `6ee8bc1`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/storageError.ts` | new | U1 |
| `src/sync-server/src/access.ts` | d006896 | U1 |
| `src/sync-server/src/agentTokens.ts` | b395882 | U1 |
| `src/sync-server/src/storage.ts` | d006896 | U1 |
| `src/sync-server/src/tutorialProgress.ts` | 868982f | U1 |
| `src/sync-server/src/history.ts` | a7d9582 | U1 |
| `src/sync-server/src/index.ts` | 868982f | U1 |
| `src/sync-server/test/storage-error.test.ts` | new | U1 |
| `src/sync-server/test/tutorial-progress-store.test.ts` | 25acfe4 | U1 |
| `src/sync-server/test/history-store.test.ts` | a7d9582 | U1 |
| `src/sync-server/component.yml` | 868982f | U2 |
| `src/sync-server/docs/interface-contract.md` | 868982f | U2 |
| `src/sync-server/docs/test-coverage.md` | 868982f | U2 |
| `docs/decisions-index.md` | 6ee8bc1 | U2 |
| `docs/component-registry.md` | 6ee8bc1 | U2 |
| `docs/dependency-graph.md` | 6ee8bc1 | U2 |
| `docs/architecture-overview.md` | 6ee8bc1 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Storage error logs (sync-server, REQ-001)

- The shared helper, the two store catches, and the wiring. Tests use a fake pool whose query rejects with a pg code.

### U2 - Living docs

- The sync-server manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/storageError.ts`, `src/sync-server/src/access.ts`, `src/sync-server/src/agentTokens.ts`, `src/sync-server/src/storage.ts`, `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/src/history.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/storage-error.test.ts`, `src/sync-server/test/tutorial-progress-store.test.ts`, `src/sync-server/test/history-store.test.ts` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No caller needs the store factories without a logger. See A-001 in the risk register.
