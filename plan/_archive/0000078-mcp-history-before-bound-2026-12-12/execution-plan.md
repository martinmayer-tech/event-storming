# Execution Plan - MCP history before bound

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000078-mcp-history-before-bound
**Version:** 0.24.33
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-history-before-bound.md](requirements/req-001-history-before-bound.md) | `get_history` refuses a `before` above the server bound |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Requests sent for a `before` above the bound | 0 | Tool tests |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | History page | 0000078-mcp-history-before-bound |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| History cursor | sync-server | `before` | agent-mcp passes it to the history route |

## Component Interactions

```mermaid
flowchart LR
  Agent[MCP agent] --> Tool[get_history schema]
  Tool -->|above the bound| Error[Input error, no request]
  Tool -->|within the bound| Server[sync-server history route]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/activity-tools.test.ts:200` lists refused inputs. Its 20-digit case still fails the pattern. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `c83cf95`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/activity.ts` | 723a004 | U1 |
| `src/agent-mcp/test/activity-tools.test.ts` | 723a004 | U1 |
| `src/agent-mcp/component.yml` | 808d4f5 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | 808d4f5 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | 808d4f5 | U2 |
| `src/sync-server/docs/openapi.yaml` | 8f22633 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Before bound (agent-mcp, REQ-001)

- Tool tests at and above the bound, then the schema refinement.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI text, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/activity.ts`, `src/agent-mcp/test/activity-tools.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No agent relies on the server error. See A-001 in the risk register.
