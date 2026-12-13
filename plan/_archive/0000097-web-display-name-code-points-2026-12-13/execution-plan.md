# Execution Plan - Web display name code points

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000097-web-display-name-code-points
**Version:** 0.24.52
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-web-display-name-code-points.md](requirements/req-001-web-display-name-code-points.md) | The user menu cuts a name at 64 code points |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Lone surrogates in a cut name | 0 | Unit test |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Claim[preferred_username] --> Cut[displayName, 64 code points]
  Cut --> Menu[UserMenu]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/auth.test.tsx:94` cuts 80 ASCII letters to 64. The result stays the same. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `d52d0d4`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/auth.ts` | 9a8bd52 | U1 |
| `src/canvas-web/test/auth.test.tsx` | 9a8bd52 | U1 |
| `src/canvas-web/docs/interface-contract.md` | 78e4c0a | U2 |
| `src/canvas-web/component.yml` | 78e4c0a | U2 |
| `src/canvas-web/docs/test-coverage.md` | 78e4c0a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Cut the name at code points (canvas-web, REQ-001)

- An emoji name test, then the `displayName` change.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/auth.ts`, `src/canvas-web/test/auth.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No test relies on the UTF-16 cut. See A-001 in the risk register.
