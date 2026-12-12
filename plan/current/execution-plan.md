# Execution Plan - Stopped canvas edits

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000052-stopped-canvas-edits
**Version:** 0.24.7
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-stopped-canvas-edits.md](requirements/req-001-stopped-canvas-edits.md) | A stopped canvas uses the read-only layout |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Edit controls on a stopped page | 0 | Page test and browser check |
| NFR-002 | Accessibility | Serious or critical axe-core violations | 0 | `a11y.spec.ts` in Playwright |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000052-stopped-canvas-edits |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  SignOut[Sign out] -->|stopSession| Destroy[session destroy]
  Destroy -->|status stopped| Page[CanvasPage]
  Page -->|readOnly| Layout[Read-only layout]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/canvas-page.test.tsx:215` drives a session to `stopped` | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins `canvas-page.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `7ab843d`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/CanvasPage.tsx` | 1b0ea85 | U1 |
| `src/canvas-web/test/canvas-page.test.tsx` | 1b0ea85 | U1 |
| `src/canvas-web/component.yml` | 1b0ea85 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 1b0ea85 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 1b0ea85 | U2 |
| `docs/decisions-index.md` | 7ab843d | U2 |
| `docs/component-registry.md` | 1b0ea85 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Read-only layout on a stopped page (canvas-web, REQ-001)

- A page test drives the fake session to `stopped`, then reads the controls.

### U2 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/canvas-page.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No path turns a stopped session back on. See A-001 in the risk register.
