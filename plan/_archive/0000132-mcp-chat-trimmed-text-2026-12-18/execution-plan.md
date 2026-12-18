# Execution Plan - MCP chat trimmed text

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000132-mcp-chat-trimmed-text
**Version:** 0.24.84
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-chat-trimmed-text.md](requirements/req-001-mcp-chat-trimmed-text.md) | send_chat posts the normalised text it checked. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Bytes posted for padded text that trims to 1 code point | under 8,192 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Tool[send_chat] --> Norm[normaliseChatText]
  Norm --> Post[POST /chat]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/chat-tools.test.ts` 0000107 AC-1 asserts the raw CRLF body. It now expects line feeds, as the server stores | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `4113286`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tools/chat.ts` | 038994b | U1 |
| `src/agent-mcp/test/chat-tools.test.ts` | 038994b | U1 |
| `src/agent-mcp/component.yml` | 19e3a6b | U2 |
| `src/agent-mcp/docs/test-coverage.md` | 19e3a6b | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - MCP chat trimmed text (agent-mcp, REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the coverage doc, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/test/chat-tools.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The server normalises chat text with the same function. See A-001 in the risk register.
