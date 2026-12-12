# Execution Plan - Chat reset after a restart

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000060-chat-seq-reset-after-restart
**Version:** 0.24.15
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-reset.md](requirements/req-001-chat-reset.md) | An open Chat panel spots a server restart and shows the new messages |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | New messages an open panel drops after a restart | 0 | Panel tests and a browser check across a restart |
| NFR-002 | Performance | Extra list requests per restart | at most 1 per reset push | Panel tests |

## API Summary

No route change. The panel calls the existing chat list route.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/chat` | Lists chat near a point | 0000060-chat-seq-reset-after-restart |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Push[Chat push] --> Check{Reset message?}
  Page[List page] --> Check
  Check -->|no| Insert[Insert in seq order]
  Check -->|page| Replace[Replace rows with page]
  Check -->|push| Reload[Show push, list again]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/chat-panel.test.tsx` checks that a repeat push keeps one row | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `e6e867b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/ChatPanel.tsx` | 833724e | U1 |
| `src/canvas-web/test/chat-panel.test.tsx` | 833724e | U1 |
| `src/canvas-web/component.yml` | a2acf4a | U2 |
| `src/canvas-web/docs/interface-contract.md` | a2acf4a | U2 |
| `src/canvas-web/docs/test-coverage.md` | e6e867b | U2 |
| `docs/decisions-index.md` | e6e867b | U2 |
| `docs/component-registry.md` | e6e867b | U2 |
| `docs/architecture-overview.md` | e6e867b | U2 |
| `docs/dependency-graph.md` | e6e867b | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat reset (canvas-web, REQ-001)

- Panel tests for a reset push and a reset catch-up, then the panel change.

### U2 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/test/chat-panel.test.tsx` | 1 | U2 documents U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The server clock moves forward across a restart. See A-001 in the risk register.
