# Execution Plan - MCP change feed renewal retry

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000058-mcp-feed-renewal-retry
**Version:** 0.16.3
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-renewal-result.md](requirements/req-001-renewal-result.md) | The token source tells a refused grant from an unreachable provider |
| [req-002-feed-retry.md](requirements/req-002-feed-retry.md) | The change feed retries for an unreachable provider |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Longest wait between feed retries | 30 s, the existing backoff cap | Feed tests with fake timers |
| NFR-002 | Security | Log lines that hold a token or a provider body | 0 | Token source tests |

## API Summary

No MCP tool or route change. The source calls the provider token endpoint, as before.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | token endpoint from discovery | `refresh_token` grant | 0000058-mcp-feed-renewal-retry |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Close[4401 close or 401] --> Renew[renewResult]
  Renew -->|renewed| Connect[Connect now]
  Renew -->|unreachable| Backoff[Wait on backoff, connect]
  Renew -->|refused| Lost[401 access-lost]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/token-source.test.ts` checks renewal failure logs | U1 |
| Behaviour change | `src/agent-mcp/test/token-renewal.test.ts` builds fake sources with `renew` and expects access lost after a failed renewal | U2 |
| Output change | `token-renewal-failed` gains `refused`. `src/agent-mcp/test/token-source.test.ts` reads the line. | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `a2acf4a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tokenSource.ts` | 70ea4c4 | U1 |
| `src/agent-mcp/test/token-source.test.ts` | 70ea4c4 | U1 |
| `src/agent-mcp/src/changeFeed.ts` | 70ea4c4 | U2 |
| `src/agent-mcp/test/token-renewal.test.ts` | 70ea4c4 | U2 |
| `src/agent-mcp/component.yml` | 6ee8bc1 | U3 |
| `src/agent-mcp/docs/interface-contract.md` | 6ee8bc1 | U3 |
| `src/agent-mcp/docs/test-coverage.md` | 6ee8bc1 | U3 |
| `docs/decisions-index.md` | a2acf4a | U3 |
| `docs/component-registry.md` | a2acf4a | U3 |
| `docs/architecture-overview.md` | a2acf4a | U3 |
| `docs/agent-mcp.md` | 6ee8bc1 | U3 |
| `docs/dependency-graph.md` | a2acf4a | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Renewal result (agent-mcp, REQ-001)

- Token source tests for 400, a thrown fetch, and 503, then `renewResult`.

### U2 - Feed retry (agent-mcp, REQ-002)

- Feed tests for an unreachable and a refused renewal, then the feed change.

### U3 - Living docs

- The agent-mcp manifest, contract, and coverage, the MCP reference, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tokenSource.ts`, `src/agent-mcp/test/token-source.test.ts` | 1 | U2 needs `renewResult` | none |
| U2 | U1 | `src/agent-mcp/src/changeFeed.ts`, `src/agent-mcp/test/token-renewal.test.ts` | 2 | Needs U1 | none |
| U3 | U2 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md`, `docs/agent-mcp.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The provider answers a refused refresh token with 400 or 401. See A-001 in the risk register.
