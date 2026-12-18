# Execution Plan - History catch-up after a failed load

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000131-history-catch-up-after-failure
**Version:** 0.24.83
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-history-catch-up-after-failure.md](requirements/req-001-history-catch-up-after-failure.md) | A catch-up after a failed first load clears the alert and shows Load older. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Usability | Stale alerts after a successful catch-up | 0 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Reconnect --> CatchUp[runCatchUp]
  CatchUp --> Rows[rows and cursor]
  CatchUp --> Ready[state ready]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/history-panel.test.tsx` catch-up cases start from a ready panel, so their assertions hold | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `fb795a3`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/HistoryPanel.tsx` | e34ea45 | U1 |
| `src/canvas-web/test/history-panel.test.tsx` | e34ea45 | U1 |
| `src/canvas-web/component.yml` | 67fa394 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 67fa394 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - History catch-up after a failed load (canvas-web, REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the coverage doc, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A catch-up that returns pages means history is available. See A-001 in the risk register.
