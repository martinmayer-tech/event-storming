# Execution Plan - Tutorial progress rate limit

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000035-tutorial-progress-rate-limit
**Version:** 0.18.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-progress-write-limit.md](requirements/req-001-progress-write-limit.md) | The progress PUT answers 429 past 20 writes per person and canvas in 10 s |
| [req-002-retry-after-refusal.md](requirements/req-002-retry-after-refusal.md) | The browser sends the latest record again 10 s after a 429 |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Progress writes accepted per person and canvas in 10 s | at most 20 | REQ-001 AC-1 test |
| NFR-002 | Performance | Database calls made by a refused write | 0 | REQ-001 AC-1 test |

## API Summary

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Gains a 429 `rate-limited` response | 0000035-tutorial-progress-rate-limit |

## Data Model Summary

No stored data change. The limiter keeps times in memory.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Limiter entry, in memory | sync-server | canvas id, subject, write times | none |

## Component Interactions

```mermaid
flowchart LR
  Web[canvas-web writer] -->|PUT| Route[tutorial progress route]
  Route --> Limit[rate limiter]
  Limit -->|under limit| Store[(tutorial_progress)]
  Limit -->|over limit| R429[429 rate-limited]
  R429 -->|wait 10 s| Web
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/sync-server/src/canvasApi.ts` PUT route | `src/sync-server/test/tutorial-progress-api.test.ts`. It sends fewer than 20 PUTs per test, so it stays valid. | U1 |
| Behaviour change: `src/canvas-web/src/tutorialProgress.ts` writer | `src/canvas-web/test/tutorial-progress-sync.test.ts` | U2 |
| Output change: `src/sync-server/docs/openapi.yaml` | `src/agent-mcp/test/docs.test.ts` reads `openapi.yaml` | U1 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | `src/sync-server/test/rate-limit.test.ts` | U1 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `1315b10`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/rateLimit.ts` | new | U1 |
| `src/sync-server/test/rate-limit.test.ts` | new | U1 |
| `src/sync-server/src/canvasApi.ts` | 25acfe4 | U1 |
| `src/sync-server/src/index.ts` | 25acfe4 | U1 |
| `src/sync-server/docs/openapi.yaml` | 25acfe4 | U1 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | 25acfe4 | U1 |
| `src/canvas-web/src/tutorialProgress.ts` | 25acfe4 | U2 |
| `src/canvas-web/test/tutorial-progress-sync.test.ts` | 25acfe4 | U2 |
| `src/sync-server/component.yml` | 25acfe4 | U3 |
| `src/canvas-web/component.yml` | 25acfe4 | U3 |
| `docs/api-index.md` | 25acfe4 | U3 |
| `docs/agent-api.md` | 25acfe4 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Server limit (sync-server, REQ-001)

- `src/rateLimit.ts` and its unit test. The route check and the 429 in `openapi.yaml`. API tests for AC-1 to AC-3.

### U2 - Browser retry (canvas-web, REQ-002)

- The writer waits 10 s after a 429 and sends the latest record. Tests use fake timers.

### U3 - Living docs

- Both component manifests and coverage pages, `docs/api-index.md`, `docs/agent-api.md`, and `docs/decisions-index.md`.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/rateLimit.ts`, `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `src/sync-server/docs/openapi.yaml`, sync-server tests | 1 | none | none |
| U2 | none | `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/test/tutorial-progress-sync.test.ts` | 1 | none | none |
| U3 | U1, U2 | component manifests, coverage pages, `docs/api-index.md`, `docs/agent-api.md`, `docs/decisions-index.md` (living docs unit) | 2 | Describes U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- One sync-server process serves a canvas. See A-001 in the risk register.
