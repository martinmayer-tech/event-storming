# Execution Plan - MCP URL query fragment

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000115-mcp-url-query-fragment
**Version:** 0.24.70
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-url-query-fragment.md](requirements/req-001-mcp-url-query-fragment.md) | The MCP config refuses a base URL with a query, fragment, or user info |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Accepted base URLs that break a tool call | 0 | Config tests |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Env[Environment] --> Config[parseConfig]
  Config -->|query, fragment, or user info| Exit[exit 1, one stderr line]
  Config -->|valid| Server[MCP server]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test sets a base URL with `?`, `#`, or user info. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds cases to `src/agent-mcp/test/config.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `860aaa0`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/config.ts` | 70ea4c4 | U1 |
| `src/agent-mcp/test/config.test.ts` | 1315b10 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | 038994b | U1 |
| `src/agent-mcp/docs/interface-contract.md` | 038994b | U2 |
| `src/agent-mcp/component.yml` | 038994b | U2 |
| `docs/agent-mcp.md` | 038994b | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse unusable base URLs (agent-mcp, REQ-001)

- The config tests, the schema change, and the coverage count.

### U2 - Living docs

- The contract, the manifest, the MCP guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/config.ts`, `src/agent-mcp/test/config.test.ts`, `src/agent-mcp/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/component.yml`, `docs/agent-mcp.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No operator sets a query or user info on purpose. See A-001 in the risk register.
