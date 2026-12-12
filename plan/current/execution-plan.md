# Execution Plan - Chat restart catch-up

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000080-chat-restart-catch-up
**Version:** 0.24.35
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-restart-catch-up.md](requirements/req-001-restart-catch-up.md) | The Chat catch-up shows the new run's messages after a restart |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | New-run messages missing after a restart catch-up | 0 | Restart probe |
| NFR-002 | Load | Chat requests per catch-up | 1 | Panel test |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/chat` | Chat catch-up | 0000080-chat-restart-catch-up |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Chat row | canvas-web | `seq`, `at` | Mirrors a sync-server chat message |

## Component Interactions

```mermaid
flowchart LR
  Link[Link returns to connected] --> Panel[Chat panel]
  Panel -->|near, no after| Server[sync-server]
  Server --> Merge[merge with the reset check]
  Merge --> Rows[Rows of the current run]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/chat-panel.test.tsx:266` expects `after: 1` in the 0000054 catch-up. It changes to a request with no `after`. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `07edc32`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/ChatPanel.tsx` | ac70afd | U1 |
| `src/canvas-web/test/chat-panel.test.tsx` | 9a8bd52 | U1 |
| `src/canvas-web/component.yml` | 07edc32 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 07edc32 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 07edc32 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Restart catch-up (canvas-web, REQ-001)

- A restart test and the changed 0000054 test, then the request with no `after`.
- Deviation: PR #81 ran `prettier --write` with no repo config, which rewrapped both history files. U1 restores their line style with the same tokens.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/test/chat-panel.test.tsx`, `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A new run that kept a near message below the shown seq reveals the reset. See A-001 in the risk register.
