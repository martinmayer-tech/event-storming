# Execution Plan - History catch-up gap

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000079-history-catch-up-gap
**Version:** 0.24.34
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-catch-up-gap.md](requirements/req-001-catch-up-gap.md) | The catch-up leaves no entry from an outage out of reach |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Outage entries out of reach after a catch-up | 0 | Outage probe |
| NFR-002 | Load | History requests per catch-up | at most 4 | Panel test |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | History catch-up | 0000079-history-catch-up-gap |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| History row | canvas-web | `id` | Mirrors a sync-server history entry |

## Component Interactions

```mermaid
flowchart LR
  Link[Link returns to connected] --> Panel[History panel]
  Panel -->|newest page| Server[sync-server]
  Server -->|page reaches shown rows| Merge[Merge in id order]
  Server -->|older page, up to 4| Server
  Server -->|no overlap| Reset[Replace older rows, set Load older cursor]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/history-panel.test.tsx` holds the 0000054 catch-up test. It returns one page with `next` null, so it stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `aa1e2e8`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/HistoryPanel.tsx` | c83cf95 | U1 |
| `src/canvas-web/test/history-panel.test.tsx` | c83cf95 | U1 |
| `src/canvas-web/component.yml` | aa1e2e8 | U2 |
| `src/canvas-web/docs/interface-contract.md` | aa1e2e8 | U2 |
| `src/canvas-web/docs/test-coverage.md` | aa1e2e8 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Catch-up gap (canvas-web, REQ-001)

- Gap tests under and over 4 pages, then the paging catch-up.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Rows that the replacement drops stay reachable through **Load older**. See A-001 in the risk register.
