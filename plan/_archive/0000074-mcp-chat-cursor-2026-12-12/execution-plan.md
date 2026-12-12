# Execution Plan - MCP chat cursor

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000074-mcp-chat-cursor
**Version:** 0.24.29
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-numeric-chat-cursor.md](requirements/req-001-numeric-chat-cursor.md) | `read_chat` takes its numeric cursor as `after` |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Input errors for a returned cursor passed back as `after` | 0 | Tool test |

## API Summary

No route change. The tool sends `after` as a decimal string, as before.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/chat` | Reads chat messages above a cursor | 0000074-mcp-chat-cursor |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| `read_chat` input | agent-mcp | `after`, `x`, `y` | `after` takes a whole number or a digit string |

## Component Interactions

```mermaid
flowchart LR
  Agent[MCP agent] -->|after: number or string| Tool[read_chat]
  Tool -->|after=decimal string| Route[GET /chat]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/chat-tools.test.ts` passes `after: "1"` | U1 |
| Output change | `src/agent-mcp/test/bin.test.ts` and `sticky-tools.test.ts` list the tool names. No schema check. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `26a5a16`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/chat.ts` | 02cb101 | U1 |
| `src/agent-mcp/test/chat-tools.test.ts` | 02cb101 | U1 |
| `src/agent-mcp/component.yml` | 994b767 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | 994b767 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | 994b767 | U2 |
| `docs/agent-mcp.md` | 994b767 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Cursor schema (agent-mcp, REQ-001)

- Two tool tests, then the schema and the query change.

### U2 - Living docs

- The manifest, contract, coverage, the MCP guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/test/chat-tools.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `docs/agent-mcp.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No agent relies on the input error for a numeric `after`. See A-001 in the risk register.
