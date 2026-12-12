# Execution Plan - coturn start argument

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000042-coturn-start-argument
**Version:** 0.24.1
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-coturn-start-argument.md](requirements/req-001-coturn-start-argument.md) | coturn starts from an empty configuration file |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Observability | False error and warning lines in a coturn start log | 0 | Start the Compose coturn and read its log |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000042-coturn-start-argument |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Compose[Compose files] -->|-c /dev/null| Coturn[coturn 4.6]
  Test[e2e file test] -->|reads| Compose
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `docker-compose.yml`, `deploy/coturn/compose.production.yml` | `src/e2e/auth/realm.test.ts`, `src/e2e/deploy/turn-production.test.ts` read the files. Neither checks `-n`. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/e2e/deploy/coturn-start.test.ts` | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `d5fd898`.

| File | Commit read | Unit |
|------|-------------|------|
| `docker-compose.yml` | b6fa8f4 | U1 |
| `deploy/coturn/compose.production.yml` | 23f361c | U1 |
| `src/e2e/deploy/coturn-start.test.ts` | new | U1 |
| `src/e2e/component.yml` | 23f361c | U2 |
| `src/e2e/docs/test-coverage.md` | 23f361c | U2 |
| `docs/decisions-index.md` | d5fd898 | U2 |
| `docs/component-registry.md` | d5fd898 | U2 |
| `docs/dependency-graph.md` | d5fd898 | U2 |
| `docs/architecture-overview.md` | d5fd898 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - coturn start argument (Compose files, REQ-001)

- A new file test reads both Compose files. Both coturn commands swap `-n` for `-c` and `/dev/null`.

### U2 - Living docs

- The e2e manifest and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `docker-compose.yml`, `deploy/coturn/compose.production.yml`, `src/e2e/deploy/coturn-start.test.ts` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- An empty configuration file has the same effect as `-n`. See A-001 in the risk register.
