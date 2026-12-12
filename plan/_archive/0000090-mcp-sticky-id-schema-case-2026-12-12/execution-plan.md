# Execution Plan - MCP sticky id schema case

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000090-mcp-sticky-id-schema-case
**Version:** 0.24.45
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-sticky-id-schema-case.md](requirements/req-001-mcp-sticky-id-schema-case.md) | The advertised schemas accept upper-case ids |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Listed sticky ids that the advertised schemas refuse | 0 | Tool listing test and Ajv probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| MCP | `tools/list` | Advertises the id pattern in both cases | 0000090-mcp-sticky-id-schema-case |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tool input schema | agent-mcp | `id.pattern` | sent by `tools/list` |

## Component Interactions

```mermaid
flowchart LR
  Host[MCP host] -->|tools/list| Mcp[agent-mcp]
  Mcp -->|id pattern, both cases| Host
  Host -->|get_sticky with listed id| Mcp
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/bin.test.ts:87` checks that the `get_sticky` pattern exists. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `e1e56a4`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/schemas.ts` | 18314a1 | U1 |
| `src/agent-mcp/test/sticky-tools.test.ts` | 18314a1 | U1 |
| `src/agent-mcp/component.yml` | 18314a1 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | 18314a1 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | 18314a1 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Pattern in both cases (agent-mcp, REQ-001)

- A tool listing test and an upper-case tool call, then the pattern.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/schemas.ts`, `src/agent-mcp/test/sticky-tools.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/agent-mcp.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No other agent-mcp schema relies on a regex flag. See A-001 in the risk register.
