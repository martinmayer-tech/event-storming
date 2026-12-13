# Execution Plan - Presence refused call

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000118-presence-refused-call
**Version:** 0.24.73
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-presence-refused-call.md](requirements/req-001-presence-refused-call.md) | A call refused with 403 marks no presence |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Presence entries from calls refused with 403 | 0 | API test |

## API Summary

No route change. Refusal codes stay as they are.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Call[REST call] --> Role[membership check]
  Role --> Checks[read-only and person-only checks]
  Checks -->|pass| Mark[mark presence]
  Checks -->|403| Refuse[no presence]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test expects presence after a 403. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/sync-server/test/presence-history-api.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9adbbdb`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/canvasApi.ts` | 36dc56a | U1 |
| `src/sync-server/test/presence-history-api.test.ts` | 723a004 | U1 |
| `src/sync-server/docs/test-coverage.md` | 6244e3b | U1 |
| `src/sync-server/docs/interface-contract.md` | 6244e3b | U2 |
| `src/sync-server/component.yml` | 6244e3b | U2 |
| `docs/api-index.md` | 6244e3b | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Check before marking presence (sync-server, REQ-001)

- The API test, the dispatch order, and the coverage count.

### U2 - Living docs

- The contract, the manifest, the API index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/canvasApi.ts`, `src/sync-server/test/presence-history-api.test.ts`, `src/sync-server/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/docs/interface-contract.md`, `src/sync-server/component.yml`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client relies on a refused call for presence. See A-001 in the risk register.
