# Execution Plan - MCP request timeout

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000037-mcp-request-timeout
**Version:** 0.16.2
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-request-timeout.md](requirements/req-001-request-timeout.md) | Each MCP call to the sync server ends within 30 s with `0 timeout` |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Longest wait for a tool call on a stalled server | 30 s plus 1 s | REQ-001 AC-1 test and a live run |

## API Summary

No route change. The MCP tools gain the error `0 timeout`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000037-mcp-request-timeout |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Tool[MCP tool] --> Client[API client]
  Client -->|fetch with a 30 s signal| Server[sync-server]
  Client -->|limit passed| Err[0 timeout]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/agent-mcp/src/apiClient.ts` | `src/agent-mcp/test/api-client.test.ts`, `src/agent-mcp/test/token-renewal.test.ts` | U1 |
| Output change: `docs/agent-mcp.md` | `src/agent-mcp/test/docs.test.ts` reads it | U2 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `a7b4b8c`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/apiClient.ts` | 70ea4c4 | U1 |
| `src/agent-mcp/test/api-client.test.ts` | 1fc9f0f | U1 |
| `src/agent-mcp/component.yml` | 1315b10 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | 676fb02 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | 1315b10 | U2 |
| `docs/agent-mcp.md` | 1315b10 | U2 |
| `docs/decisions-index.md` | a7b4b8c | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Request timeout (agent-mcp, REQ-001)

- `createApiClient` adds the signal and the `0 timeout` mapping. Tests use a fake `fetch` that honours the signal.

### U2 - Living docs

- The agent-mcp manifest, interface contract, and coverage, `docs/agent-mcp.md`, and `docs/decisions-index.md`.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/apiClient.ts`, `src/agent-mcp/test/api-client.test.ts` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `docs/agent-mcp.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No REST call needs more than 30 s on a working server. See A-001 in the risk register.
