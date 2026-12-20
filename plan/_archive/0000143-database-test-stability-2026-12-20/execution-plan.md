# Execution Plan - Stable database and order tests

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000143-database-test-stability
**Version:** 0.24.95
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-database-test-stability.md](requirements/req-001-database-test-stability.md) | The sync-server suite holds with ties and machine pauses. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Tie test passes with a frozen clock | 6 of 6 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Tests[sync-server tests] --> Reset[resetDatabase: one statement]
  Tests --> Limits[30 s limits]
  Tests --> Compare[compare by text]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/phase-notes-api.test.ts` kind filter and export cases change their comparison | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/test-stability.test.ts`, matched by the Vitest default include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `b810764`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/test/phase-notes-api.test.ts` | de83ad8 | U1 |
| `src/sync-server/test/pg.ts` | 25acfe4 | U1 |
| `src/sync-server/vitest.config.ts` | d006896 | U1 |
| `src/sync-server/test/test-stability.test.ts` | new | U1 |
| `src/sync-server/component.yml` | b810764 | U2 |
| `src/sync-server/docs/test-coverage.md` | b810764 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Stable database and order tests (sync-server, REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the coverage doc, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/test/phase-notes-api.test.ts`, `src/sync-server/test/pg.ts`, `src/sync-server/vitest.config.ts`, `src/sync-server/test/test-stability.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A machine pause stays under about 10 s. See A-001 in the risk register.
