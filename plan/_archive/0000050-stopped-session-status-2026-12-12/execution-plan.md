# Execution Plan - Stopped session status

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000050-stopped-session-status
**Version:** 0.24.6
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-stopped-session-status.md](requirements/req-001-stopped-session-status.md) | A stopped session shows Not syncing |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Stopped sessions that show a live link state | 0 | Link-state tests and a browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000050-stopped-session-status |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  SignOut[Sign-out] -->|destroy| Session[Canvas session]
  Session -->|stopped| Page[Status line]
  Provider[Provider close] -.->|ignored after destroy| Session
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/session.ts` destroy | `src/canvas-web/test/link-state.test.ts:269` destroys a session | U1 |
| Output change: "Not syncing" label | `src/canvas-web/test/canvas-page.test.tsx` reads the status line. `src/e2e/tests/offline.spec.ts` signs out. | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join `link-state.test.ts` and `canvas-page.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3ec46c1`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/session.ts` | b6fa8f4 | U1 |
| `src/canvas-web/src/CanvasPage.tsx` | 96dfa6c | U1 |
| `src/canvas-web/src/styles.css` | 3996125 | U1 |
| `src/canvas-web/test/link-state.test.ts` | b395882 | U1 |
| `src/canvas-web/test/canvas-page.test.tsx` | b395882 | U1 |
| `src/canvas-web/component.yml` | 3ec46c1 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 3ec46c1 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 3ec46c1 | U2 |
| `docs/decisions-index.md` | 3ec46c1 | U2 |
| `docs/component-registry.md` | 3ec46c1 | U2 |
| `docs/dependency-graph.md` | 3ec46c1 | U2 |
| `docs/architecture-overview.md` | 3ec46c1 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Stopped link state (canvas-web, REQ-001)

- The `stopped` state in the session and its page label, with link-state and page tests.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/session.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/link-state.test.ts`, `src/canvas-web/test/canvas-page.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- "Not syncing" reads clearly beside the sign-out alert. See A-001 in the risk register.
