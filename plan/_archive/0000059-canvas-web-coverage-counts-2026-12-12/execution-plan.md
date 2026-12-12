# Execution Plan - Coverage counts

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000059-canvas-web-coverage-counts
**Version:** 0.24.2
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-correct-counts.md](requirements/req-001-correct-counts.md) | Each coverage doc reports counts that match its rows and its suite |
| [req-002-count-guard.md](requirements/req-002-count-guard.md) | A test fails when a coverage doc drifts |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Guard test duration | under 1 s | Vitest duration for the file |
| NFR-002 | Integrity | Files the guard writes | 0 | Code review of the test |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | none | 0000059-canvas-web-coverage-counts |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Guard[coverage-counts.test.ts] -->|reads| Docs[src/*/docs/test-coverage.md]
  Guard -->|lists| Files[test files on disk]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/e2e/repo/coverage-counts.test.ts`. `src/e2e/vitest.config.ts` gains `repo/**/*.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `adde874`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/repo/coverage-counts.test.ts` | new | U1 |
| `src/e2e/vitest.config.ts` | 23f361c | U1 |
| `src/canvas-web/docs/test-coverage.md` | a2acf4a | U2 |
| `src/board-model/docs/test-coverage.md` | b6fa8f4 | U2 |
| `src/sync-server/docs/test-coverage.md` | 3ec46c1 | U2 |
| `src/e2e/docs/test-coverage.md` | 7ab843d | U2 |
| `src/e2e/component.yml` | fd63568 | U3 |
| `docs/decisions-index.md` | adde874 | U3 |
| `docs/component-registry.md` | adde874 | U3 |
| `docs/architecture-overview.md` | adde874 | U3 |
| `docs/dependency-graph.md` | adde874 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Count guard (e2e, REQ-002)

- The guard test with fixture strings for drift, then the repo docs. The repo case stays RED until U2.

### U2 - Correct counts (four docs, REQ-001)

- The four coverage docs, with the e2e rows for the new guard file.

### U3 - Living docs

- The e2e manifest, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/repo/coverage-counts.test.ts`, `src/e2e/vitest.config.ts` | 1 | U2 needs the guard to go GREEN | none |
| U2 | U1 | `src/canvas-web/docs/test-coverage.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/docs/test-coverage.md`, `src/e2e/docs/test-coverage.md` | 2 | Needs U1 | none |
| U3 | U2 | `src/e2e/component.yml`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Every sync-server case outside the unit list is an integration case. See A-001 in the risk register.
