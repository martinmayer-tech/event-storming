# Execution Plan - Chat seq floor spec

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000116-chat-seq-floor-spec
**Version:** 0.24.71
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-seq-floor-spec.md](requirements/req-001-chat-seq-floor-spec.md) | The spec states the chat sequence floor |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Spec chat rules that the store breaks | 0 | Guard test |

## API Summary

No route change. Two schema descriptions change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Sweep[chat sweep] -->|drops canvas| Floor[sequence floor]
  Floor --> Cursor[cursor of an empty canvas]
  Floor --> Seq[first seq of a canvas]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/sync-server/test/chat-store.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `af02ca5`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/docs/openapi.yaml` | 860aaa0 | U1 |
| `src/sync-server/test/chat-store.test.ts` | 969922a | U1 |
| `src/sync-server/docs/test-coverage.md` | 860aaa0 | U1 |
| `src/sync-server/docs/interface-contract.md` | 860aaa0 | U2 |
| `src/sync-server/component.yml` | 860aaa0 | U2 |
| `docs/agent-api.md` | 860aaa0 | U2 |
| `docs/api-index.md` | 860aaa0 | U2 |

## Units

Each test goes RED before its spec text goes GREEN.

### U1 - State the floor in the spec (sync-server, REQ-001)

- The guard test, the two descriptions, and the coverage count.

### U2 - Living docs

- The contract, the manifest, the agent API guide, the API index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/docs/openapi.yaml`, `src/sync-server/test/chat-store.test.ts`, `src/sync-server/docs/test-coverage.md` | 1 | The only spec unit | none |
| U2 | U1 | `src/sync-server/docs/interface-contract.md`, `src/sync-server/component.yml`, `docs/agent-api.md`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client treats `seq` 1 as the first message. See A-001 in the risk register.
