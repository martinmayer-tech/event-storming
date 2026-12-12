# Execution Plan - Sync server configuration in its manifest

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000048-sync-server-config-manifest
**Version:** 0.18.3
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sync-server-config-manifest.md](requirements/req-001-sync-server-config-manifest.md) | The manifest and contract table name every setting the code reads |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Operability | Settings read in `src/` with no manifest entry | 0 | Guard test |
| NFR-002 | Security | Secret values in the manifest | 0 | PR credential scan |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000048-sync-server-config-manifest |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Source[src/*.ts env reads] -->|names| Test[Guard test]
  Manifest[component.yml Environment input] -->|names| Test
  Table[interface-contract.md Environment table] -->|names| Test
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No code changes. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/config-manifest.test.ts`. Vitest picks up `test/*.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `7a3bdcd`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/test/config-manifest.test.ts` | new | U1 |
| `src/sync-server/component.yml` | 969922a | U1 |
| `src/sync-server/docs/interface-contract.md` | 969922a | U1 |
| `src/sync-server/docs/test-coverage.md` | 969922a | U2 |
| `docs/decisions-index.md` | 7a3bdcd | U2 |
| `docs/component-registry.md` | 7a3bdcd | U2 |
| `docs/dependency-graph.md` | 7a3bdcd | U2 |
| `docs/architecture-overview.md` | 7a3bdcd | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Environment input and guard test (sync-server, REQ-001)

- The guard test, then the manifest input and the TURN reader fix that make it pass.

### U2 - Living docs

- The sync-server coverage, the decisions index, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/test/config-manifest.test.ts`, `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Every read takes the form `env.NAME` or `env["NAME"]`. See A-001 in the risk register.
