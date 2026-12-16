# Execution Plan - Firefox keyboard test order

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000126-firefox-canvas-tab-trap
**Version:** 0.24.76
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-firefox-keyboard-test-order.md](requirements/req-001-firefox-keyboard-test-order.md) | The keyboard test passes in each engine |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Coverage | Expected failures in the keyboard spec | 0 | Playwright run |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Focus[focused element] --> Order{target before it?}
  Order -->|yes| Back[Shift+Tab]
  Order -->|no| Forward[Tab]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `keyboard.spec.ts`: each `tabTo` call | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6dd0c33`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/tests/keyboard.spec.ts` | 6dd0c33 | U1 |
| `src/e2e/docs/quirks.md` | 6dd0c33 | U2 |
| `src/e2e/component.yml` | 6dd0c33 | U2 |
| `docs/component-registry.md` | 6dd0c33 | U2 |
| `docs/dependency-graph.md` | 6dd0c33 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Tab direction (e2e, REQ-001)

- Drop the Firefox `test.fail`, so the spec goes RED in Firefox. Then `tabTo` picks the direction.

### U2 - Living docs

- The quirks row, the manifest, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/tests/keyboard.spec.ts` | 1 | The only code unit | ports 1234 and 5173 |
| U2 | U1 | `src/e2e/docs/quirks.md`, `src/e2e/component.yml`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Every control the test reaches sits in one tab order. See A-001 in the risk register.
