# Execution Plan - Catch-up token

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000076-catch-up-token
**Version:** 0.24.31
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-fresh-rest-token.md](requirements/req-001-fresh-rest-token.md) | Each REST call sends a fresh token |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | REST calls refused for an expired token after an outage | 0 | Outage probe |

## API Summary

No route change. The clients call the same routes with a renewed bearer token.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/chat` | Chat catch-up | 0000076-catch-up-token |
| GET | `/api/v1/canvases/{canvasId}/history` | History catch-up | 0000076-catch-up-token |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Bearer source | canvas-web | none | `auth.getAccessToken` feeds each REST client |

## Component Interactions

```mermaid
flowchart LR
  Panel[Chat or History panel] --> Client[REST client]
  Client -->|await| Auth[getAccessToken]
  Auth -->|renews near expiry| IdP[Identity client]
  Client -->|fresh bearer| Server[sync-server]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/chat-panel.test.tsx`, `history-panel.test.tsx`, `share-panel.test.tsx`, `voice-manager.test.ts`, and `tutorial-progress-sync.test.ts` build the clients with a plain string source. The type keeps that form. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/canvas-web/test/rest-token.test.ts` | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6254806`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/main.tsx` | 25acfe4 | U1 |
| `src/canvas-web/src/chatApi.ts` | 676fb02 | U1 |
| `src/canvas-web/src/historyApi.ts` | 723a004 | U1 |
| `src/canvas-web/src/shareApi.ts` | b395882 | U1 |
| `src/canvas-web/src/voiceApi.ts` | b6fa8f4 | U1 |
| `src/canvas-web/src/tutorialProgressApi.ts` | 25acfe4 | U1 |
| `src/canvas-web/src/auth.ts` | 25acfe4 | U1 |
| `src/canvas-web/test/chat-panel.test.tsx` | ac70afd | U1 |
| `src/canvas-web/test/rest-token.test.ts` | new | U1 |
| `src/canvas-web/component.yml` | 6254806 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 6254806 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 6254806 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Bearer source (canvas-web, REQ-001)

- Client tests and a chat catch-up test, then the awaited source and the wiring.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/*Api.ts`, `src/canvas-web/src/auth.ts`, `src/canvas-web/src/main.tsx`, `src/canvas-web/test/rest-token.test.ts`, `src/canvas-web/test/chat-panel.test.tsx` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A renewal before a REST call costs no more than the provider's renewal. See A-001 in the risk register.
