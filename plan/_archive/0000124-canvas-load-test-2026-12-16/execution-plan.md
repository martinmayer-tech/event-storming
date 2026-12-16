# Execution Plan - Canvas load test

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000124-canvas-load-test
**Version:** 0.24.77
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-canvas-load-test.md](requirements/req-001-canvas-load-test.md) | One command loads a canvas with people and agents and reports latency and convergence |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Scale | Actors on one canvas by default | 50 people and 10 agents | Report header |
| NFR-002 | Correctness | Clients that differ from `GET /stickies` after the run | 0 | Convergence check |
| NFR-003 | Latency | Reported p95 against the 200 ms target | stated per actor kind | Report |

## API Summary

No route change. The load test calls `POST /agent-tokens`, and `POST`, `PATCH`, `DELETE`, and `GET` on `/stickies`.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  People[50 people: Hocuspocus providers] --> Proxy[delay proxy, 50 ms per hop]
  Proxy --> Sync[sync server, memory]
  Agents[10 agents: REST] --> Sync
  Sync --> Check[convergence check: every client and GET /stickies]
  Check --> Report[load-report.json and load-report.md]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | U1 adds `src/e2e/perf/load.test.ts` and `src/e2e/perf/load.perf.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `a9ca952`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/perf/load.ts` | new | U1 |
| `src/e2e/perf/load.test.ts` | new | U1 |
| `src/e2e/perf/load.config.ts` | new | U1 |
| `src/e2e/perf/load.perf.ts` | new | U1 |
| `src/e2e/package.json` | 678bc5e | U1 |
| `package.json` | b6d89ce | U1 |
| `src/e2e/docs/test-coverage.md` | 6dd0c33 | U1 |
| `src/e2e/docs/interface-contract.md` | b6044e3 | U2 |
| `src/e2e/component.yml` | a9ca952 | U2 |
| `README.md` | 6dd0c33 | U2 |
| `docs/component-registry.md` | a9ca952 | U2 |
| `docs/dependency-graph.md` | a9ca952 | U2 |
| `docs/architecture-overview.md` | a9ca952 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Load module and runner (e2e, REQ-001)

- The unit tests, `load.ts`, the Playwright runner, the scripts, and the coverage counts.

### U2 - Living docs

- The README, the interface contract, the manifest, and the living docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/perf/load*.ts`, `src/e2e/package.json`, `package.json`, `src/e2e/docs/test-coverage.md` | 1 | The only code unit | port 1242 |
| U2 | U1 | `src/e2e/docs/interface-contract.md`, `src/e2e/component.yml`, `README.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- One test user can hold many sessions. See A-001 in the risk register.
