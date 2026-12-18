# Execution Plan - Backlog id counter check

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000129-backlog-id-counter-check
**Version:** 0.24.81
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-backlog-id-counter-check.md](requirements/req-001-backlog-id-counter-check.md) | A reservation never returns a spent id |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Integrity | Reserved ids at or below an id in use | 0 | node:test |

## API Summary

No route change.

## Data Model Summary

No stored data changes. The counter file keeps its format.

## Component Interactions

```mermaid
flowchart LR
  Reserve[reserve-id.mjs] --> Counter[plan/backlog/.next-id]
  Reserve --> Plan[plan folders and roadmap.md]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `ravintio-north-star/tests/backlog-setup.test.mjs` runs `--init-only`, which this run leaves as it was | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `aabf41e`.

| File | Commit read | Unit |
|------|-------------|------|
| `ravintio-north-star/scripts/reserve-id.mjs` | 651bb31 | U1 |
| `ravintio-north-star/tests/backlog-setup.test.mjs` | 651bb31 | U1 |
| `ravintio-north-star/component.yml` | 063e2a3 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Counter floor (ravintio-north-star, REQ-001)

- The tests, then the floor in `reserve-id.mjs`.

### U2 - Living docs

- The pack manifest and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `ravintio-north-star/scripts/reserve-id.mjs`, `ravintio-north-star/tests/backlog-setup.test.mjs` | 1 | The only code unit | none |
| U2 | U1 | `ravintio-north-star/component.yml`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Every id in use appears in a plan name or a roadmap row. See A-001 in the risk register.
