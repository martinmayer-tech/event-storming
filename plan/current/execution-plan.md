# Execution Plan - Share panel refresh

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000073-share-panel-refresh
**Version:** 0.24.28
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-refresh-after-refusal.md](requirements/req-001-refresh-after-refusal.md) | A refused change reloads the list |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Stale rows left after a refused change | 0 | Panel tests |

## API Summary

No route change. The panel calls the existing list routes once more after a refusal.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/members` | Lists members and invites | 0000073-share-panel-refresh |
| GET | `/api/v1/canvases/{canvasId}/agent-tokens` | Lists agent tokens | 0000073-share-panel-refresh |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Access list view | canvas-web | `members`, `invites` | Reloads after any change |

## Component Interactions

```mermaid
flowchart LR
  Click[Owner click] --> Change[change]
  Change -->|success| Reload[refresh]
  Change -->|refusal| Reload
  Reload --> Show[show refusal]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/share-panel.test.tsx` checks refused invites and the single-submit guard | U1 |
| Output change | `src/canvas-web/test/panel-focus.test.tsx` renders the panel. No refused change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `8f22633`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/SharePanel.tsx` | 02cb101 | U1 |
| `src/canvas-web/test/share-panel.test.tsx` | 02cb101 | U1 |
| `src/canvas-web/component.yml` | 521b323 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 521b323 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 521b323 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Reload after refusal (canvas-web, REQ-001)

- Two panel tests, then the reload in both `change()` functions.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/test/share-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- One extra list request after a refusal costs little. See A-001 in the risk register.
