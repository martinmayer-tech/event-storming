# Execution Plan - Sticky text length unit

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000081-sticky-text-length-unit
**Version:** 0.24.36
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sticky-length-unit.md](requirements/req-001-sticky-length-unit.md) | The MCP sticky tools count text and notes in UTF-16 code units |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Requests sent for text or a note over 500 UTF-16 units | 0 | Tool tests |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/stickies` | Add a sticky | 0000081-sticky-text-length-unit |
| PATCH | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | Update a sticky | 0000081-sticky-text-length-unit |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky | sync-server | `text`, `note` | agent-mcp writes them through the sticky routes |

## Component Interactions

```mermaid
flowchart LR
  Agent[MCP agent] --> Tool[add_sticky or update_sticky schema]
  Tool -->|over 500 UTF-16 units| Error[Input error, no request]
  Tool -->|within the limit| Server[sync-server sticky routes]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/sticky-tools.test.ts` checks the listed schemas. `maxLength` stays 500, so it stays green. | U1 |
| Output change | Tool descriptions change. `src/agent-mcp/test/docs.test.ts` reads the guides. | U2 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `e34ea45`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/schemas.ts` | 994b767 | U1 |
| `src/agent-mcp/test/sticky-tools.test.ts` | 994b767 | U1 |
| `src/agent-mcp/component.yml` | aa1e2e8 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | aa1e2e8 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | aa1e2e8 | U2 |
| `src/sync-server/docs/openapi.yaml` | aa1e2e8 | U2 |
| `docs/agent-mcp.md` | aa1e2e8 | U2 |
| `docs/agent-api.md` | aa1e2e8 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Length unit (agent-mcp, REQ-001)

- Tool tests over and at the limit, then the UTF-16 check.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI text, agent guides, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/schemas.ts`, `src/agent-mcp/test/sticky-tools.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-mcp.md`, `docs/agent-api.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No agent relies on the server error. See A-001 in the risk register.
