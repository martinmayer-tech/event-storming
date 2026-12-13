# Execution Plan - MCP feed forbidden ends access

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000117-mcp-feed-forbidden-ends-access
**Version:** 0.24.72
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-feed-forbidden-ends-access.md](requirements/req-001-mcp-feed-forbidden-ends-access.md) | A 403 `forbidden` refusal ends feed access |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Stream attempts after a 403 `forbidden` refusal | 0 | Feed test |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Server[sync server] -->|403 forbidden| Feed[change feed]
  Feed --> Lost[access-lost]
  Lost --> Tool[get_changes: 401 access-lost]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/change-feed.test.ts:330` uses 500 for the backoff case, which stays | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/agent-mcp/test/change-feed.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6244e3b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/changeFeed.ts` | adde874 | U1 |
| `src/agent-mcp/test/change-feed.test.ts` | dda06f4 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | af02ca5 | U1 |
| `src/agent-mcp/docs/interface-contract.md` | af02ca5 | U2 |
| `src/agent-mcp/component.yml` | af02ca5 | U2 |
| `docs/agent-mcp.md` | af02ca5 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - End access on 403 (agent-mcp, REQ-001)

- The feed test, the refusal rule, and the coverage count.

### U2 - Living docs

- The contract, the manifest, the MCP guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/changeFeed.ts`, `src/agent-mcp/test/change-feed.test.ts`, `src/agent-mcp/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/component.yml`, `docs/agent-mcp.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The stream answers 403 `forbidden` only to a caller with no role. See A-001 in the risk register.
