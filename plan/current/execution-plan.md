# Execution Plan - MCP read chat pair check

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000110-mcp-read-chat-pair-check
**Version:** 0.24.65
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-read-chat-pair-check.md](requirements/req-001-mcp-read-chat-pair-check.md) | MCP `read_chat` refuses a lone coordinate with -32602 |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Bad tool inputs whose text lacks the -32602 prefix | 0 | Tool test |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Host[MCP host] --> SDK[SDK input check]
  SDK --> Tool[read_chat handler]
  Tool --> Route[GET chat route]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/chat-tools.test.ts:206` accepts either text. U1 makes the pair cases expect the SDK text. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `986cff7`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/chat.ts` | 5c2db29 | U1 |
| `src/agent-mcp/test/chat-tools.test.ts` | 5c2db29 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | 986cff7 | U1 |
| `src/agent-mcp/docs/interface-contract.md` | 5c2db29 | U2 |
| `src/agent-mcp/component.yml` | 986cff7 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refine the read_chat input (agent-mcp, REQ-001)

- The tool test, the schema change, and the coverage count.

### U2 - Living docs

- The contract line, the manifest, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/test/chat-tools.test.ts`, `src/agent-mcp/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The SDK lists a refined object schema with its properties. See A-001 in the risk register.
