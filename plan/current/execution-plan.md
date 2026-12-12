# Execution Plan - Nudge clamped position

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000067-nudge-clamped-position
**Version:** 0.24.22
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-nudge-announcement.md](requirements/req-001-nudge-announcement.md) | The live region reads the written position |
| [req-002-move-direction.md](requirements/req-002-move-direction.md) | No move against its direction or on an untouched axis |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | Announcements that name a position the sticky did not reach | 0 | Page tests |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | none | 0000067-nudge-clamped-position |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky | board-model | `x`, `y` | The page writes only changed axes |

## Component Interactions

```mermaid
flowchart LR
  Key[Arrow key or drag] -->|move target| Page[canvas-web handleMove]
  Page -->|changed axes| Model[board-model updateSticky]
  Page -->|written position| Live[Live region]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/keyboard-move.test.tsx` checks Move mode and its announcements | U1 |
| Output change | `src/canvas-web/test/canvas-page.test.tsx` and drag tests call `onMove` through the mocked scene. none found that read the clamp. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `f073db9`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/CanvasPage.tsx` | 994b767 | U1 |
| `src/canvas-web/test/keyboard-move.test.tsx` | 994b767 | U1 |
| `src/canvas-web/component.yml` | 994b767 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 994b767 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 994b767 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Move target (canvas-web, REQ-001 and REQ-002)

- Move mode tests at the edge and for far stickies, then the move target and the announcement.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/keyboard-move.test.tsx` | 1 | Only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- An inward nudge on a far axis may jump to the range edge. See A-001 in the risk register.
