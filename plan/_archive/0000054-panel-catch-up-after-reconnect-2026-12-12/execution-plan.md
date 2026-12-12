# Execution Plan - Panel catch-up after reconnect

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000054-panel-catch-up-after-reconnect
**Version:** 0.24.9
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-catch-up.md](requirements/req-001-chat-catch-up.md) | An open Chat panel catches up after a reconnect |
| [req-002-history-catch-up.md](requirements/req-002-history-catch-up.md) | An open History panel catches up after a reconnect |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | List requests per open panel per reconnect | 1 | Panel tests |
| NFR-002 | Reliability | Missed rows shown after the link returns | every row of the gap, up to 50 history entries | Browser check |

## API Summary

No route change. Both panels call existing routes.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/chat` | `listChat` with `after`, `x`, and `y` | 0000054-panel-catch-up-after-reconnect |
| GET | `/api/v1/canvases/{canvasId}/history` | `listHistory` with `limit` | 0000054-panel-catch-up-after-reconnect |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Session[session.onStatus] -->|connected| Chat[ChatPanel]
  Session -->|connected| History[HistoryPanel]
  Chat -->|listChat after seq| Server[sync-server]
  History -->|listHistory newest page| Server
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/chat-panel.test.tsx` renders `ChatPanel` | U1 |
| Behaviour change | `src/canvas-web/test/history-panel.test.tsx` renders `HistoryPanel` | U2 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the panel test files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3a054e5`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/ChatPanel.tsx` | 2baedaf | U1 |
| `src/canvas-web/test/chat-panel.test.tsx` | 2baedaf | U1 |
| `src/canvas-web/src/CanvasPage.tsx` | 3a054e5 | U1, U2 |
| `src/canvas-web/src/HistoryPanel.tsx` | 2328963 | U2 |
| `src/canvas-web/test/history-panel.test.tsx` | 2328963 | U2 |
| `src/canvas-web/component.yml` | 3a054e5 | U3 |
| `src/canvas-web/docs/interface-contract.md` | 3a054e5 | U3 |
| `src/canvas-web/docs/test-coverage.md` | 3a054e5 | U3 |
| `docs/decisions-index.md` | 3a054e5 | U3 |
| `docs/component-registry.md` | 3a054e5 | U3 |
| `docs/architecture-overview.md` | 3a054e5 | U3 |
| `docs/dependency-graph.md` | 3a054e5 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat catch-up (canvas-web, REQ-001)

- Panel tests for an open and a closed panel, then the status hook and the page wiring.

### U2 - History catch-up (canvas-web, REQ-002)

- A panel test for the newest page merge, then the status hook and the page wiring.

### U3 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/test/chat-panel.test.tsx`, `src/canvas-web/src/CanvasPage.tsx` | 1 | U2 edits `CanvasPage.tsx` too | none |
| U2 | U1 | `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx`, `src/canvas-web/src/CanvasPage.tsx` | 2 | Shares `CanvasPage.tsx` with U1 | none |
| U3 | U2 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A gap holds fewer than 50 history changes. See A-001 in the risk register.
