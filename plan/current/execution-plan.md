# Execution Plan - History catch-up upsert

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000077-history-catch-up-upsert
**Version:** 0.24.32
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-catch-up-upsert.md](requirements/req-001-catch-up-upsert.md) | The catch-up replaces known rows with the server version |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Rows in the newest page that differ from the server after a catch-up | 0 | Outage probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | History catch-up | 0000077-history-catch-up-upsert |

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
  Server --> Merge[catchUp upsert]
  Merge --> Rows[Rows in id order]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/history-panel.test.tsx` holds the 0000054 catch-up test. Its ids and times agree, so id order keeps it green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9a8bd52`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/HistoryPanel.tsx` | 833724e | U1 |
| `src/canvas-web/test/history-panel.test.tsx` | 833724e | U1 |
| `src/canvas-web/component.yml` | 9a8bd52 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 9a8bd52 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 9a8bd52 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Catch-up upsert (canvas-web, REQ-001)

- A catch-up test with a merged entry, then the upsert and the id sort.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The page holds the server's current version of each entry. See A-001 in the risk register.
