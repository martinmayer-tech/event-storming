# Execution Plan - MCP agent token expiry doc

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000102-mcp-agent-token-expiry-doc
**Version:** 0.24.57
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-agent-token-expiry-doc.md](requirements/req-001-mcp-agent-token-expiry-doc.md) | The MCP guide states the agent token expiry |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | MCP guide expiry claims that differ from the code | 0 | Repo guard |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Tokens[agentTokens.ts expiry days] --> Guard[agent doc guard]
  Guide[docs/agent-mcp.md] --> Guard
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

Read from `origin/main` at `24604fb`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/repo/agent-doc-limits.test.ts` | 24604fb | U1 |
| `docs/agent-mcp.md` | 6d1c357 | U1 |
| `src/e2e/docs/test-coverage.md` | 24604fb | U1 |
| `src/e2e/component.yml` | 24604fb | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Guard and fix the expiry claim (e2e, REQ-001)

- The guard test, the guide fix, and the coverage count.

### U2 - Living docs

- The manifest and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/repo/agent-doc-limits.test.ts`, `docs/agent-mcp.md`, `src/e2e/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/e2e/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The MCP process cannot renew an agent token. See A-001 in the risk register.
