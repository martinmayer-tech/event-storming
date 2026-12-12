# Execution Plan - Text limits in code points

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000063-text-length-code-points
**Version:** 0.24.18
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-chat-code-points.md](requirements/req-001-mcp-chat-code-points.md) | `send_chat` counts code points after a trim |
| [req-002-agent-name-code-points.md](requirements/req-002-agent-name-code-points.md) | **Agent name** allows 64 code points after a trim |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Texts the server accepts that a client refuses | 0 | Tool and form tests, and the live checks |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Chat message | sync-server | `text` | Unchanged |
| Agent token | sync-server | `name` | Unchanged |

## Component Interactions

```mermaid
flowchart LR
  Agent[MCP send_chat] -->|code points after trim| Chat[POST /chat]
  Owner[Agent name field] -->|code points after trim| Tokens[POST /agent-tokens]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/chat-tools.test.ts` checks the `send_chat` schema | U1 |
| Behaviour change | `src/canvas-web/test/share-panel.test.tsx` checks the **Agent name** form | U2 |
| Output change | `src/agent-mcp/test/bin.test.ts` lists tool names only. none found for the schema. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `05f5465`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/chat.ts` | 676fb02 | U1 |
| `src/agent-mcp/test/chat-tools.test.ts` | 676fb02 | U1 |
| `src/canvas-web/src/SharePanel.tsx` | 44b4ccc | U2 |
| `src/canvas-web/test/share-panel.test.tsx` | 44b4ccc | U2 |
| `src/agent-mcp/component.yml` | adde874 | U3 |
| `src/canvas-web/component.yml` | 05f5465 | U3 |
| `src/agent-mcp/docs/interface-contract.md` | adde874 | U3 |
| `src/canvas-web/docs/interface-contract.md` | 05f5465 | U3 |
| `src/agent-mcp/docs/test-coverage.md` | adde874 | U3 |
| `src/canvas-web/docs/test-coverage.md` | 05f5465 | U3 |
| `docs/agent-mcp.md` | 05f5465 | U3 |
| `docs/decisions-index.md` | 05f5465 | U3 |
| `docs/component-registry.md` | 05f5465 | U3 |
| `docs/architecture-overview.md` | 05f5465 | U3 |
| `docs/dependency-graph.md` | 05f5465 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - MCP chat code points (agent-mcp, REQ-001)

- Tool tests with emoji text and an over-limit text, then the schema change.

### U2 - Agent name code points (canvas-web, REQ-002)

- Form tests with an emoji name and a long name, then the form change.

### U3 - Living docs

- The manifests, contracts, and coverage, the MCP guide, the decisions index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/test/chat-tools.test.ts` | 1 | none | none |
| U2 | none | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/test/share-panel.test.tsx` | 1 | none | none |
| U3 | U1, U2 | `src/agent-mcp/component.yml`, `src/canvas-web/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/canvas-web/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/canvas-web/docs/test-coverage.md`, `docs/agent-mcp.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client relies on the `send_chat` schema `maxLength`. See A-001 in the risk register.
