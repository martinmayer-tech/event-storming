# Execution Plan - Token rate limit doc

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000101-token-rate-limit-doc
**Version:** 0.24.56
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-token-rate-limit-doc.md](requirements/req-001-token-rate-limit-doc.md) | The agent docs state the chat limit per token |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Agent doc claims that differ from the chat limit | 0 | Repo guard |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Chat[chat.ts limit and window] --> Guard[repo guard]
  Docs[agent-api.md and README.md] --> Guard
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/e2e/repo/agent-doc-limits.test.ts`. `src/e2e/repo/coverage-counts.test.ts` needs a row for it. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `1d848ab`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/repo/agent-doc-limits.test.ts` | new | U1 |
| `docs/agent-api.md` | d52d0d4 | U1 |
| `README.md` | 3b62df1 | U1 |
| `src/e2e/docs/test-coverage.md` | 1d848ab | U1 |
| `src/e2e/component.yml` | 1d848ab | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Guard and fix the rate limit claim (e2e, REQ-001)

- The guard test, the two doc fixes, and the coverage row.

### U2 - Living docs

- The manifest and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/repo/agent-doc-limits.test.ts`, `docs/agent-api.md`, `README.md`, `src/e2e/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/e2e/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No other route limits agent tokens. See A-001 in the risk register.
