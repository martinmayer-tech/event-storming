# Execution Plan - Chat body cap

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000082-chat-body-cap
**Version:** 0.24.37
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-body-cap.md](requirements/req-001-chat-body-cap.md) | The chat route accepts any message the text rule allows, however the JSON escapes it |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Valid chat messages refused for body size | 0 | Route tests |
| NFR-002 | Security | Largest chat body the server reads | 8192 bytes | Route tests |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/chat` | Post a chat message | 0000082-chat-body-cap |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Chat message | sync-server | `text`, `x`, `y` | held in memory only |

## Component Interactions

```mermaid
flowchart LR
  Client[Chat client] --> Route[POST chat]
  Route -->|over 8192 bytes| Error[400 body-too-large]
  Route -->|within the cap| Text[Text rule, 500 code points]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/chat-api.test.ts:210` pads a body to about 5030 bytes and expects `body-too-large`. The pad grows past 8192 bytes. | U1 |
| Output change | `src/agent-mcp/test/docs.test.ts` reads the guides. | U2 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `18314a1`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/canvasApi.ts` | c62ddc9 | U1 |
| `src/sync-server/test/chat-api.test.ts` | 676fb02 | U1 |
| `src/sync-server/component.yml` | 8f22633 | U2 |
| `src/sync-server/docs/interface-contract.md` | 8f22633 | U2 |
| `src/sync-server/docs/test-coverage.md` | 8f22633 | U2 |
| `src/sync-server/docs/openapi.yaml` | 18314a1 | U2 |
| `docs/agent-api.md` | 18314a1 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat body cap (sync-server, REQ-001)

- Route tests for an escaped message at the text limit and a body over 8192 bytes, then the constant.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI text, agent guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/canvasApi.ts`, `src/sync-server/test/chat-api.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client relies on a 4096-byte refusal. See A-001 in the risk register.
