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
| [req-001-database-test-stability.md](requirements/req-001-database-test-stability.md) | A failed test points to a real fault, and stickies keep their creation order. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Full suites in a row with no failure | 3 | clean-clone-test.mjs |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `b810764`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/index.ts` | 3afa8e4 | U1 |
| `src/board-model/test/board-model.test.ts` | 994b767 | U1 |
| `src/sync-server/test/pg.ts` | 25acfe4 | U1 |
| `src/sync-server/vitest.config.ts` | d006896 | U1 |
| `src/sync-server/test/storage.test.ts` | 25acfe4 | U1 |
| `src/board-model/component.yml` | 3afa8e4 | U2 |
| `src/sync-server/component.yml` | b810764 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Stable database and order tests (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/index.ts`, `src/board-model/test/board-model.test.ts`, `src/sync-server/test/pg.ts`, `src/sync-server/vitest.config.ts`, `src/sync-server/test/storage.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/board-model/component.yml`, `src/sync-server/component.yml`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No process adds more than 10,000 stickies in one burst. See A-001 in the risk register.
