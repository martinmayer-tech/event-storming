# Execution Plan - Share panel fresh list

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000045-share-panel-fresh-list
**Version:** 0.24.3
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-share-panel-fresh-list.md](requirements/req-001-share-panel-fresh-list.md) | The Share panel shows only the latest access list |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Renders of an access list older than the latest answer | 0 | Panel tests and a browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000045-share-panel-fresh-list |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Open[Open Share] -->|clear list| State[Access list state]
  Open -->|request n| Route[Access route]
  Route -->|answer n, latest only| State
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/SharePanel.tsx` | `src/canvas-web/test/share-panel.test.tsx` | U1 |
| Output change: "Loading members" on open | `src/e2e/tests/access.spec.ts`, `src/e2e/tests/a11y.spec.ts` open the panel | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins `src/canvas-web/test/share-panel.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `2328963`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/SharePanel.tsx` | ca8943d | U1 |
| `src/canvas-web/test/share-panel.test.tsx` | ca8943d | U1 |
| `src/canvas-web/component.yml` | 2328963 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 2328963 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 2328963 | U2 |
| `docs/decisions-index.md` | 2328963 | U2 |
| `docs/component-registry.md` | 2328963 | U2 |
| `docs/dependency-graph.md` | 2328963 | U2 |
| `docs/architecture-overview.md` | 2328963 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Share panel fresh list (canvas-web, REQ-001)

- The list reset on open and the request counter, with panel tests over a held fake API.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/test/share-panel.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A short loading text costs less than a stale list. See A-001 in the risk register.
