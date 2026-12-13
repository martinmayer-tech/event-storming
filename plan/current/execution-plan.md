# Execution Plan - Chat CRLF line break

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000106-chat-crlf-line-break
**Version:** 0.24.61
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-crlf-line-break.md](requirements/req-001-chat-crlf-line-break.md) | Chat takes CRLF and CR as a line feed |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Chat requests with a CRLF line break that get 400 | 0 | Unit test and route probe |

## API Summary

No route change. `POST /api/v1/canvases/{canvasId}/chat` takes CRLF and stores LF.

## Data Model Summary

Chat stays in memory. Stored text holds LF only.

## Component Interactions

```mermaid
flowchart LR
  Client[API client or MCP] -->|CRLF text| Route[sync-server chat route]
  Route --> Check[board-model normaliseChatText]
  Check -->|LF text| Route
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/chat.test.ts:33` expects "cr\rtext" to give null. U1 changes it to expect "cr\ntext". | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/board-model/test/chat.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `657ca6f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/chat.ts` | 676fb02 | U1 |
| `src/board-model/test/chat.test.ts` | 676fb02 | U1 |
| `src/board-model/docs/test-coverage.md` | d52d0d4 | U1 |
| `src/board-model/docs/interface-contract.md` | d52d0d4 | U2 |
| `src/board-model/component.yml` | d52d0d4 | U2 |
| `src/sync-server/docs/openapi.yaml` | 19c41ff | U2 |
| `docs/agent-api.md` | 19c41ff | U2 |
| `src/agent-mcp/docs/interface-contract.md` | db5f991 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Turn CR into a line feed (board-model, REQ-001)

- The tests, the normaliser fix, and the coverage count.

### U2 - Living docs

- The contracts, the spec, the guide, the manifest, and the docs the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/chat.ts`, `src/board-model/test/chat.test.ts`, `src/board-model/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/board-model/docs/interface-contract.md`, `src/board-model/component.yml`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `src/agent-mcp/docs/interface-contract.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client relies on a 400 for a CR. See A-001 in the risk register.
