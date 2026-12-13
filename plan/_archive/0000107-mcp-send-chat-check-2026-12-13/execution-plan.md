# Execution Plan - MCP send chat check

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000107-mcp-send-chat-check
**Version:** 0.24.62
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-send-chat-check.md](requirements/req-001-mcp-send-chat-check.md) | MCP `send_chat` applies the shared chat check |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Texts where the tool and the server disagree | 0 | Tool tests |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Agent[MCP agent] --> Tool[send_chat schema]
  Tool -->|normaliseChatText| Model[board-model]
  Tool -->|POST /chat| Server[sync-server]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/chat-tools.test.ts:133` reads "500 code points after a trim" in the schema description. The description keeps it. | U1 |
| Output change | `src/agent-mcp/test/chat-tools.test.ts:179` matches "Input validation error". The message keeps that prefix. | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds tests to `src/agent-mcp/test/chat-tools.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `0dd8d23`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/chat.ts` | 808d4f5 | U1 |
| `src/agent-mcp/test/chat-tools.test.ts` | 808d4f5 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | 6d1c357 | U1 |
| `src/agent-mcp/docs/interface-contract.md` | 0dd8d23 | U2 |
| `src/agent-mcp/component.yml` | 6d1c357 | U2 |
| `docs/agent-mcp.md` | 50c705a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Shared chat check in send_chat (agent-mcp, REQ-001)

- The tool tests, the schema fix, and the coverage count.

### U2 - Living docs

- The contract, the MCP guide, the manifest, and the docs the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/test/chat-tools.test.ts`, `src/agent-mcp/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/component.yml`, `docs/agent-mcp.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The server and the tool run the same function. See A-001 in the risk register.
