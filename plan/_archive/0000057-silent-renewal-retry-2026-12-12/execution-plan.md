# Execution Plan - Silent renewal retry

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000057-silent-renewal-retry
**Version:** 0.24.12
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-renewal-retry.md](requirements/req-001-renewal-retry.md) | A network renewal failure keeps the canvas and retries |
| [req-002-ended-session-stop.md](requirements/req-002-ended-session-stop.md) | A refused renewal still asks for a reload |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Wait before the first retry | 1 s | Session tests with fake timers |
| NFR-002 | Performance | Longest wait between retries | 30 s | Session tests with fake timers |

## API Summary

No route change. The renewal calls the identity provider through `oidc-client-ts`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | none | 0000057-silent-renewal-retry |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Connect[Token for connect] -->|renewal fails| Kind{Ended?}
  Kind -->|yes| Stop[Reload prompt]
  Kind -->|no| Wait[Offline, wait 1 s to 30 s]
  Wait --> Connect
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/link-state.test.ts` builds `RenewalError(false)` and expects a stop | U1 |
| Behaviour change | `src/canvas-web/test/canvas-page.test.tsx` builds `RenewalError(false)` and expects the reload prompt | U1 |
| Behaviour change | `src/canvas-web/test/auth.test.tsx` checks `RenewalError.offline` | U2 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3bd0f7b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/auth.ts` | d6e1264 | U1, U2 |
| `src/canvas-web/src/session.ts` | 1b0ea85 | U1 |
| `src/canvas-web/test/link-state.test.ts` | 1b0ea85 | U1 |
| `src/canvas-web/test/canvas-page.test.tsx` | 702d966 | U1 |
| `src/canvas-web/test/auth.test.tsx` | 3996125 | U2 |
| `src/canvas-web/component.yml` | 3bd0f7b | U3 |
| `src/canvas-web/docs/interface-contract.md` | 3bd0f7b | U3 |
| `src/canvas-web/docs/test-coverage.md` | 3bd0f7b | U3 |
| `docs/decisions-index.md` | 3bd0f7b | U3 |
| `docs/component-registry.md` | 3bd0f7b | U3 |
| `docs/architecture-overview.md` | 3bd0f7b | U3 |
| `docs/dependency-graph.md` | 3bd0f7b | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Renewal retry (canvas-web, REQ-001)

- Session tests with fake timers for the kept canvas, the backoff, and `destroy`. Then the `ended` field and the retry in `session.ts`.

### U2 - Ended session stop (canvas-web, REQ-002)

- Auth tests for a refused code and a network error, then the code check in `auth.ts`.

### U3 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/auth.ts`, `src/canvas-web/src/session.ts`, `src/canvas-web/test/link-state.test.ts`, `src/canvas-web/test/canvas-page.test.tsx` | 1 | U2 edits `auth.ts` too | none |
| U2 | U1 | `src/canvas-web/src/auth.ts`, `src/canvas-web/test/auth.test.tsx` | 2 | Shares `auth.ts` with U1 | none |
| U3 | U2 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The provider answers a dead session with an OAuth error code. See A-001 in the risk register.
