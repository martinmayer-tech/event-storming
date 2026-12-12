# Execution Plan - Fractional coordinate save

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000075-fractional-coordinate-save
**Version:** 0.24.30
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-fractional-save.md](requirements/req-001-fractional-save.md) | The Edit form saves a fractional position |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Saves blocked by a step mismatch | 0 | Form test and browser run |

## API Summary

No route change. The form writes to the canvas document, as before.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No REST call changes | 0000075-fractional-coordinate-save |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Edit form inputs | canvas-web | `x`, `y` | Take any finite number in range |

## Component Interactions

```mermaid
flowchart LR
  Form[Edit form] -->|any finite x and y| Parse[parseCoordinate]
  Parse --> Update[updateSticky]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/edit-move-delete.test.tsx` checks the form range | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `808d4f5`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/StickyEditForm.tsx` | 994b767 | U1 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | 994b767 | U1 |
| `src/canvas-web/component.yml` | 26a5a16 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 26a5a16 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 26a5a16 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Input step (canvas-web, REQ-001)

- A form test, then the step on both inputs.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/StickyEditForm.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No user relies on the step arrows moving by whole units from `min`. See A-001 in the risk register.
