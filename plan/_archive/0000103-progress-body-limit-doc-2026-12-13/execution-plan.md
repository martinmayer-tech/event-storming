# Execution Plan - Progress body limit doc

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000103-progress-body-limit-doc
**Version:** 0.24.58
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-progress-body-limit-doc.md](requirements/req-001-progress-body-limit-doc.md) | The agent guide and the OpenAPI intro state the progress body cap |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Body cap claims that differ from the code | 0 | Repo guard |

## API Summary

No route change. The OpenAPI intro text changes.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Progress[tutorialProgress.ts cap] --> Guard[agent doc guard]
  Guide[docs/agent-api.md] --> Guard
  Spec[openapi.yaml intro] --> Guard
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/e2e/repo/agent-doc-limits.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `50c705a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/repo/agent-doc-limits.test.ts` | 50c705a | U1 |
| `docs/agent-api.md` | 24604fb | U1 |
| `src/sync-server/docs/openapi.yaml` | d52d0d4 | U1 |
| `src/e2e/docs/test-coverage.md` | 50c705a | U1 |
| `src/e2e/component.yml` | 50c705a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Guard and fix the cap claims (e2e, REQ-001)

- The guard test, the guide and spec fixes, and the coverage count.

### U2 - Living docs

- The manifest and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/repo/agent-doc-limits.test.ts`, `docs/agent-api.md`, `src/sync-server/docs/openapi.yaml`, `src/e2e/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/e2e/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No other route has a body cap the docs omit. See A-001 in the risk register.
