# Execution Plan - Yjs single-value fields

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000111-yjs-single-value-fields
**Version:** 0.24.66
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-yjs-single-value-fields.md](requirements/req-001-yjs-single-value-fields.md) | The update check refuses a multi-value map item |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Forged updates that store a hidden value past the check | 0 | Schema and update-check tests |

## API Summary

No route change.

## Data Model Summary

No stored data changes. The rule narrows which Yjs updates the server accepts.

## Component Interactions

```mermaid
flowchart LR
  Client[Yjs or REST writer] --> Check[sync-server update check]
  Check --> Schema[board-model checkChangedStickies]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test writes a multi-value item. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds tests to `src/board-model/test/schema.test.ts` and `src/sync-server/test/update-check.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `038994b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/schema.ts` | e4e17a2 | U1 |
| `src/board-model/test/schema.test.ts` | e4e17a2 | U1 |
| `src/sync-server/test/update-check.test.ts` | de83ad8 | U1 |
| `src/board-model/docs/test-coverage.md` | 0dd8d23 | U1 |
| `src/sync-server/docs/test-coverage.md` | 807107f | U1 |
| `src/board-model/docs/interface-contract.md` | 0dd8d23 | U2 |
| `src/board-model/component.yml` | 0dd8d23 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse multi-value items (board-model, REQ-001)

- The schema tests, the update-check test, the check, and the coverage counts.

### U2 - Living docs

- The contract, the manifest, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/schema.ts`, `src/board-model/test/schema.test.ts`, `src/sync-server/test/update-check.test.ts`, `src/board-model/docs/test-coverage.md`, `src/sync-server/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/board-model/docs/interface-contract.md`, `src/board-model/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- `Y.Map.set` writes one value per item. See A-001 in the risk register.
