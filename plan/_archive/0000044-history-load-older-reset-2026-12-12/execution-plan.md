# Execution Plan - History load older reset

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000044-history-load-older-reset
**Version:** 0.24.2
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-history-load-older-reset.md](requirements/req-001-history-load-older-reset.md) | Load older works after a close during a load |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Reloads needed to reach older history after a close during a load | 0 | A panel test and a browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000044-history-load-older-reset |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Open[Open History] -->|reset| State[Panel state with loadingOlder]
  Older[Load older] -->|before cursor| Route[History route]
  Route -->|stale generation dropped| State
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/HistoryPanel.tsx` | `src/canvas-web/test/history-panel.test.tsx` | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins `src/canvas-web/test/history-panel.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `96dfa6c`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/HistoryPanel.tsx` | ca8943d | U1 |
| `src/canvas-web/test/history-panel.test.tsx` | d02037c | U1 |
| `src/canvas-web/component.yml` | 96dfa6c | U2 |
| `src/canvas-web/docs/interface-contract.md` | 96dfa6c | U2 |
| `src/canvas-web/docs/test-coverage.md` | 96dfa6c | U2 |
| `docs/decisions-index.md` | 96dfa6c | U2 |
| `docs/component-registry.md` | 96dfa6c | U2 |
| `docs/dependency-graph.md` | 96dfa6c | U2 |
| `docs/architecture-overview.md` | 96dfa6c | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - History load older reset (canvas-web, REQ-001)

- The open effect reset, with a panel test that closes during a load.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The panel stays mounted while closed. See A-001 in the risk register.
