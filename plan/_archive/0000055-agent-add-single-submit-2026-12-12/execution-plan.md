# Execution Plan - Single submit for Add agent and Invite

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000055-agent-add-single-submit
**Version:** 0.24.10
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-agent-single-submit.md](requirements/req-001-agent-single-submit.md) | Add agent and Revoke run one request at a time |
| [req-002-share-single-submit.md](requirements/req-002-share-single-submit.md) | Invite, Remove, and Withdraw run one request at a time |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Agent tokens issued per **Add agent** double click | 1 | Panel tests and a browser check |

## API Summary

No route change. The panel calls existing routes.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/agent-tokens` | `issueAgentToken`, one per submit | 0000055-agent-add-single-submit |
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | `putInvite`, one per submit | 0000055-agent-add-single-submit |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Owner[Owner submit] --> Guard{Busy flag set?}
  Guard -->|yes| Ignore[No request]
  Guard -->|no| Api[ShareApi request]
  Api --> Clear[Clear the busy flag]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/share-panel.test.tsx` renders `SharePanel` | U1, U2 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the panel test file. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `833724e`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/SharePanel.tsx` | 9c6864e | U1, U2 |
| `src/canvas-web/test/share-panel.test.tsx` | 9c6864e | U1, U2 |
| `src/canvas-web/component.yml` | 833724e | U3 |
| `src/canvas-web/docs/interface-contract.md` | 833724e | U3 |
| `src/canvas-web/docs/test-coverage.md` | 833724e | U3 |
| `docs/decisions-index.md` | 833724e | U3 |
| `docs/component-registry.md` | 833724e | U3 |
| `docs/architecture-overview.md` | 833724e | U3 |
| `docs/dependency-graph.md` | 833724e | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Agent single submit (canvas-web, REQ-001)

- Panel tests for a double submit and a later submit, then the busy flag in `AgentsSection`.

### U2 - Share single submit (canvas-web, REQ-002)

- A panel test for a double invite, then the busy flag in `SharePanel`.

### U3 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/test/share-panel.test.tsx` | 1 | U2 edits the same files | none |
| U2 | U1 | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/test/share-panel.test.tsx` | 2 | Shares `SharePanel.tsx` with U1 | none |
| U3 | U2 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- None.
